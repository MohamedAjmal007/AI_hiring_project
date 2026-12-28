import { Outlet } from 'react-router-dom';
import { SidebarShell } from './SidebarShell';

export function PublicLayout() {
  return (
    <SidebarShell showFooter>
      <Outlet />
    </SidebarShell>
  );
}
