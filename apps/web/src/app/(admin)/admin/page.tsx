import type { AppRole } from "@smart-clinic/shared";

const portalRole: AppRole = "admin";

export default function Page() {
  return (
    <>
      <h1>Cổng quản trị</h1>
      <p data-role={portalRole}>{portalRole}</p>
    </>
  );
}
