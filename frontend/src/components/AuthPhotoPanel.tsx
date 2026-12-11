import loginTrading from "../assets/login-trading.jpg";

export function AuthPhotoPanel() {
  return (
    <aside className="relative hidden w-[44%] shrink-0 overflow-hidden border-r border-white/5 bg-forestDeep md:block">
      <img
        src={loginTrading}
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-forestDeep/45 via-transparent to-transparent" />
    </aside>
  );
}
