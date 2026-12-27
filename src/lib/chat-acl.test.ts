import { describe, expect, it } from "vitest";
import { canChannel, effectiveChannelRole, type ChannelResource, type ChannelSubject } from "./chat-acl";

const org: ChannelResource = { visibility: "ORG", members: {} };
const priv: ChannelResource = {
    visibility: "PRIVATE",
    members: { u2: "MEMBER", u3: "VIEWER" },
};
const restricted: ChannelResource = {
    visibility: "ORG",
    members: { u3: "VIEWER" },
};

const alice: ChannelSubject = { userId: "u1", orgRole: "OWNER" };
const bob: ChannelSubject = { userId: "u2", orgRole: "ADMIN" };
const carol: ChannelSubject = { userId: "u3", orgRole: "MEMBER" };
const outsider: ChannelSubject = { userId: "u9", orgRole: null };

describe("canChannel — чистая ACL каналов", () => {
    it("ORG: любой участник организации читает и пишет", () => {
        expect(canChannel(bob, "channel:read", org)).toBe(true);
        expect(canChannel(bob, "channel:write", org)).toBe(true);
        expect(canChannel(carol, "channel:write", org)).toBe(true);
    });

    it("ORG: явный VIEWER делает пользователя read-only", () => {
        expect(canChannel(carol, "channel:read", restricted)).toBe(true);
        expect(canChannel(carol, "channel:write", restricted)).toBe(false);
        expect(effectiveChannelRole(carol, restricted)).toBe("VIEWER");
    });

    it("PRIVATE: без явного ChannelMember доступа нет", () => {
        expect(canChannel(bob, "channel:read", priv)).toBe(true);
        expect(canChannel(bob, "channel:write", priv)).toBe(true);
        expect(canChannel(carol, "channel:read", priv)).toBe(true);
        expect(canChannel(carol, "channel:write", priv)).toBe(false);
        expect(canChannel({ userId: "u4", orgRole: "ADMIN" }, "channel:read", priv)).toBe(false);
    });

    it("OWNER организации имеет break-glass доступ ко всем каналам", () => {
        expect(canChannel(alice, "channel:read", priv)).toBe(true);
        expect(canChannel(alice, "channel:write", priv)).toBe(true);
        expect(effectiveChannelRole(alice, priv)).toBe("MEMBER");
    });

    it("не участник организации не имеет доступа, даже если есть в members", () => {
        const ghost: ChannelSubject = { userId: "u2", orgRole: null };
        expect(canChannel(ghost, "channel:read", org)).toBe(false);
        expect(canChannel(ghost, "channel:read", priv)).toBe(false);
        expect(canChannel(outsider, "channel:read", priv)).toBe(false);
    });
});
