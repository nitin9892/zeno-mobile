import { SettingsTabsNav } from "./settings-tabs";

export default function AdminSettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-6">
      <SettingsTabsNav />
      {children}
    </div>
  );
}
