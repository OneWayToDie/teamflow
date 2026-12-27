import { describe, expect, it } from "vitest";
import { can, canAssignGrant, effectiveBoardRole, type AclBoardResource, type AclSubject } from "./acl";

const alice: AclSubject = { userId: "u-alice", orgRole: "OWNER" };
const bob: AclSubject = { userId: "u-bob", orgRole: "ADMIN" };
const carol: AclSubject = { userId: "u-carol", orgRole: "MEMBER" };
const outsider: AclSubject = { userId: "u-out", orgRole: null };

const orgBoard: AclBoardResource = { visibility: "ORG", grants: {} };
const privateBoard: AclBoardResource = {
    visibility: "PRIVATE",
    grants: { "u-bob": "ADMIN", "u-carol": "VIEWER" },
};
const restrictedBoard: AclBoardResource = {
    visibility: "RESTRICTED",
    grants: { "u-carol": "MEMBER" },
};

describe("effectiveBoardRole", () => {
    it("denies non-members even if their id is present in grants", () => {
        expect(effectiveBoardRole(outsider, { visibility: "PRIVATE", grants: { "u-out": "OWNER" } })).toBeNull();
    });

    it("keeps organization OWNER in control on every visibility", () => {
        expect(effectiveBoardRole(alice, orgBoard)).toBe("OWNER");
        expect(effectiveBoardRole(alice, privateBoard)).toBe("OWNER");
        expect(effectiveBoardRole(alice, restrictedBoard)).toBe("OWNER");
    });

    it("uses membership role as baseline for ORG boards", () => {
        expect(effectiveBoardRole(bob, orgBoard)).toBe("ADMIN");
        expect(effectiveBoardRole(carol, orgBoard)).toBe("MEMBER");
    });

    it("requires explicit grants for PRIVATE and RESTRICTED boards", () => {
        expect(effectiveBoardRole(bob, privateBoard)).toBe("ADMIN");
        expect(effectiveBoardRole(carol, privateBoard)).toBe("VIEWER");
        expect(effectiveBoardRole(carol, restrictedBoard)).toBe("MEMBER");
        expect(effectiveBoardRole(bob, restrictedBoard)).toBeNull();
    });

    it("lets an explicit grant elevate, but never demote, the ORG baseline", () => {
        expect(effectiveBoardRole(carol, { visibility: "ORG", grants: { "u-carol": "ADMIN" } })).toBe("ADMIN");
        expect(effectiveBoardRole(bob, { visibility: "ORG", grants: { "u-bob": "VIEWER" } })).toBe("ADMIN");
    });
});

describe("can", () => {
    it("allows ORG members to read; only ADMIN+ may share", () => {
        expect(can(carol, "board:read", orgBoard)).toBe(true);
        expect(can(carol, "board:write", orgBoard)).toBe(true);
        expect(can(carol, "board:share", orgBoard)).toBe(false);
        expect(can(bob, "board:share", orgBoard)).toBe(true);
        expect(can(alice, "board:share", orgBoard)).toBe(true);
    });

    it("denies access to private boards without an explicit grant", () => {
        expect(can(carol, "board:read", restrictedBoard)).toBe(true);
        expect(can(carol, "board:write", restrictedBoard)).toBe(true);
        expect(can(carol, "board:share", restrictedBoard)).toBe(false);
        expect(can(bob, "board:read", restrictedBoard)).toBe(false);
        expect(can(bob, "board:write", restrictedBoard)).toBe(false);
        expect(can(alice, "board:write", restrictedBoard)).toBe(true);
    });

    it("gives VIEWER read-only access", () => {
        expect(can(carol, "board:read", privateBoard)).toBe(true);
        expect(can(carol, "board:write", privateBoard)).toBe(false);
        expect(can(carol, "board:share", privateBoard)).toBe(false);
    });

    it("gives ADMIN grant full management, including share", () => {
        expect(can(bob, "board:read", privateBoard)).toBe(true);
        expect(can(bob, "board:write", privateBoard)).toBe(true);
        expect(can(bob, "board:share", privateBoard)).toBe(true);
    });

    it("denies everything to outsiders and unknown actions", () => {
        expect(can(outsider, "board:read", privateBoard)).toBe(false);
        expect(can(outsider, "board:write", orgBoard)).toBe(false);
        expect(can(outsider, "board:share", orgBoard)).toBe(false);
        expect(can(alice, "board:delete" as never, orgBoard)).toBe(false);
    });
});

describe("canAssignGrant", () => {
    it("prevents privilege escalation", () => {
        expect(canAssignGrant(bob, "OWNER", orgBoard)).toBe(false);
        expect(canAssignGrant(bob, "ADMIN", orgBoard)).toBe(true);
        expect(canAssignGrant(bob, "MEMBER", privateBoard)).toBe(true);
        expect(canAssignGrant(bob, "OWNER", privateBoard)).toBe(false);
        expect(canAssignGrant(alice, "OWNER", privateBoard)).toBe(true);
    });

    it("denies grant management to MEMBER and VIEWER", () => {
        expect(canAssignGrant(carol, "VIEWER", orgBoard)).toBe(false);
        expect(canAssignGrant(carol, "VIEWER", { visibility: "RESTRICTED", grants: { "u-carol": "VIEWER" } })).toBe(false);
    });
});
