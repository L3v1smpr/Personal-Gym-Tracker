"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  FileDown,
  ListChecks,
  Moon,
  Play,
  Sun,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/layout/brand-logo";
import { useTheme } from "@/components/layout/theme-provider";
import { Button } from "@/components/ui/button";

const NAV_ITEMS = [
  { href: "/hoy", label: "Hoy", icon: Dumbbell },
  { href: "/rutinas", label: "Rutinas", icon: ListChecks },
  { href: "/ejercicios", label: "Ejercicios", icon: BookOpen },
  { href: "/progreso", label: "Progreso", icon: BarChart3 },
  { href: "/exportar", label: "Exportar", icon: FileDown },
] as const;

export function AppShell({
  children,
  displayName,
  activeSessionId,
}: {
  children: React.ReactNode;
  displayName: string;
  activeSessionId: string | null;
}) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const [collapsed, setCollapsed] = React.useState(false);

  // En el Modo Pantalla Grande ocultamos el chrome lateral/inferior para dedicar 100% del viewport
  const isTvMode = pathname.endsWith("/pantalla-grande");
  if (isTvMode) {
    return <div className="min-h-screen bg-bg text-text-primary">{children}</div>;
  }

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="flex min-h-screen bg-bg text-text-primary">
      {/* Sidebar Desktop colapsable (> 1024px) */}
      <aside
        className={cn(
          "hidden lg:flex lg:flex-col lg:shrink-0 border-r border-border bg-surface transition-[width] duration-200 sticky top-0 h-screen",
          collapsed ? "lg:w-[76px]" : "lg:w-[252px]"
        )}
      >
        <div className="flex h-16 items-center justify-between px-4 border-b border-border">
          <Link href="/hoy" className="min-w-0">
            <BrandLogo compact={collapsed} />
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-elevated hover:text-text-primary cursor-pointer"
            aria-label={collapsed ? "Expandir menú lateral" : "Contraer menú lateral"}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Navegación principal">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                  active
                    ? "bg-accent-soft text-accent"
                    : "text-text-secondary hover:bg-surface-elevated hover:text-text-primary",
                  collapsed && "justify-center px-0"
                )}
                title={collapsed ? item.label : undefined}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {!collapsed ? <span className="truncate">{item.label}</span> : null}
              </Link>
            );
          })}

          {activeSessionId ? (
            <Link
              href={`/entrenar/${activeSessionId}`}
              className={cn(
                "mt-3 flex min-h-11 items-center gap-2.5 rounded-xl bg-accent px-3 text-sm font-bold text-accent-fg transition-colors hover:bg-accent-hover",
                collapsed && "justify-center px-0"
              )}
              title="Reanudar sesión activa"
            >
              <Play className="h-4 w-4 shrink-0 fill-current" />
              {!collapsed ? <span className="truncate">Sesión activa</span> : null}
            </Link>
          ) : null}
        </nav>

        <div className="space-y-1 border-t border-border p-3">
          <button
            type="button"
            onClick={toggleTheme}
            className={cn(
              "flex min-h-10 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-text-secondary hover:bg-surface-elevated hover:text-text-primary cursor-pointer",
              collapsed && "justify-center px-0"
            )}
            aria-label={theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4 shrink-0" />
            ) : (
              <Moon className="h-4 w-4 shrink-0" />
            )}
            {!collapsed ? (
              <span>{theme === "dark" ? "Modo claro" : "Modo oscuro"}</span>
            ) : null}
          </button>

          <Link
            href="/perfil"
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
              isActive("/perfil")
                ? "bg-accent-soft text-accent"
                : "text-text-secondary hover:bg-surface-elevated hover:text-text-primary",
              collapsed && "justify-center px-0"
            )}
          >
            <User className="h-4 w-4 shrink-0" />
            {!collapsed ? <span className="truncate">{displayName}</span> : null}
          </Link>
        </div>
      </aside>

      {/* Contenedor principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header compacto móvil / tablet */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-bg/90 px-4 backdrop-blur-md lg:hidden pt-safe">
          <Link href="/hoy">
            <BrandLogo />
          </Link>
          <div className="flex items-center gap-1.5">
            {activeSessionId && !pathname.startsWith("/entrenar/") ? (
              <Button size="sm" asChild>
                <Link href={`/entrenar/${activeSessionId}`}>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Activa
                </Link>
              </Button>
            ) : null}
            <Button
              size="iconSm"
              variant="ghost"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Activar modo claro" : "Activar modo oscuro"}
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>
            <Button size="iconSm" variant="ghost" asChild>
              <Link href="/perfil" aria-label="Perfil y ajustes">
                <User className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </header>

        {/* Sub-nav horizontal para Tablet (768px - 1024px) */}
        <div className="hidden md:flex lg:hidden items-center gap-1 border-b border-border bg-surface px-4 py-2 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-h-9 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors",
                  active
                    ? "bg-accent-soft text-accent"
                    : "text-text-secondary hover:bg-surface-elevated hover:text-text-primary"
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </div>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-24 pt-5 sm:px-6 md:pb-8 lg:px-8 lg:pt-7">
          {children}
        </main>
      </div>

      {/* Navegación inferior fija Smartphone (< 768px) */}
      <nav
        aria-label="Navegación móvil"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-surface/95 backdrop-blur-md md:hidden pb-safe"
      >
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium transition-colors",
                  active ? "text-accent" : "text-text-muted hover:text-text-primary"
                )}
              >
                <Icon className={cn("h-5 w-5", active && "stroke-[2.4]")} />
                <span className="truncate max-w-full">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
