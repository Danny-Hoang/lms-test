import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';

const navItems = [
  { to: '/classes', label: 'Classes', description: 'Lich hoc va dang ky' },
  { to: '/parents', label: 'Parents', description: 'Thong tin phu huynh' },
  { to: '/students', label: 'Students', description: 'Ho so hoc vien' },
  { to: '/subscriptions', label: 'Subscriptions', description: 'Goi hoc va so buoi' },
];

function getPageHeading(pathname: string): { title: string; summary: string } {
  if (pathname.startsWith('/parents')) {
    return {
      title: 'Quan ly phu huynh',
      summary: 'Tao moi, tim kiem theo ID va xem danh sach hoc sinh lien quan.',
    };
  }

  if (pathname.startsWith('/students')) {
    return {
      title: 'Quan ly hoc sinh',
      summary: 'Theo doi ho so hoc vien va lien ket phu huynh nhanh gon.',
    };
  }

  if (pathname.startsWith('/subscriptions')) {
    return {
      title: 'Quan ly goi hoc',
      summary: 'Kiem tra tien do, so buoi con lai va su dung session ngay tren giao dien.',
    };
  }

  return {
    title: 'Bang lich lop hoc',
    summary: 'Xem toan bo lich trong tuan, tao lop moi va dang ky hoc vien ngay tai cho.',
  };
}

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const pageHeading = getPageHeading(location.pathname);

  return (
    <div className="app-shell">
      <div className="mx-auto flex min-h-screen max-w-[1680px]">
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-80 transform bg-slate-950 px-6 py-8 text-white shadow-2xl transition-transform duration-300 lg:static lg:translate-x-0 ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex h-full flex-col">
            <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.32em] text-indigo-200">
                Learning Ops
              </p>
              <Link to="/classes" className="mt-3 block text-3xl font-semibold text-white">
                Northstar LMS
              </Link>
              <p className="mt-3 text-sm leading-6 text-slate-300">
                Giao dien dieu phoi cho trung tam hoc tap nho gon, ro rang va san sang cho tac vu
                hang ngay.
              </p>
            </div>

            <nav className="mt-8 flex-1 space-y-3">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `block rounded-2xl border px-4 py-3 transition ${
                      isActive
                        ? 'border-indigo-400/60 bg-indigo-500/15 text-white'
                        : 'border-white/8 bg-white/0 text-slate-300 hover:border-white/15 hover:bg-white/5 hover:text-white'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-semibold">{item.label}</span>
                        <span
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] ${
                            isActive ? 'bg-white/15 text-indigo-100' : 'bg-white/8 text-slate-400'
                          }`}
                        >
                          Open
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-6 text-slate-400">{item.description}</p>
                    </>
                  )}
                </NavLink>
              ))}
            </nav>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
              <p className="font-semibold text-white">Trang thai dashboard</p>
              <p className="mt-2 leading-6">
                Luong du lieu duoc to chuc theo tung nghiep vu de de ban giao va mo rong.
              </p>
            </div>
          </div>
        </aside>

        {mobileOpen ? (
          <button
            type="button"
            aria-label="Dong menu"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 z-30 bg-slate-950/45 lg:hidden"
          />
        ) : null}

        <div className="flex min-h-screen flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/80 px-4 py-4 backdrop-blur-sm sm:px-6 lg:px-10">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileOpen((current) => !current)}
                  className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-indigo-200 hover:text-indigo-700 lg:hidden"
                >
                  Menu
                </button>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.28em] text-indigo-600">
                    Front Desk
                  </p>
                  <h1 className="mt-1 text-2xl font-semibold text-slate-950">
                    {pageHeading.title}
                  </h1>
                </div>
              </div>

              <div className="hidden rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-right sm:block">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
                  Snapshot
                </p>
                <p className="mt-1 text-sm text-slate-700">Van hanh hang ngay cho trung tam</p>
              </div>
            </div>
            <p className="mt-4 max-w-3xl text-sm leading-6 text-slate-600">{pageHeading.summary}</p>
          </header>

          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
