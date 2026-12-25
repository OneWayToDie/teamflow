import { SettingsView } from "@/components/settings/SettingsView";
import { mockGrants, mockUsers } from "@/lib/mock-data";

export default function SettingsPage() {
    return <SettingsView users={mockUsers} grants={mockGrants} />;
}
