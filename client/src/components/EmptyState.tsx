import type { LucideIcon } from "lucide-react";
import { isValidElement, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

interface EmptyStateProps {
  icon?: string | ReactNode | LucideIcon;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  className?: string;
}

function renderIcon(icon: EmptyStateProps["icon"]) {
  if (!icon) return null;
  if (typeof icon === "string" || isValidElement(icon)) return icon;
  const Icon = icon as LucideIcon;
  return <Icon className="h-6 w-6 text-cyan-300" />;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  actionLabel,
  actionHref,
  onAction,
  className = "",
}: EmptyStateProps) {
  const label = action?.label ?? actionLabel;
  const handleClick = action?.onClick ?? onAction;

  return (
    <div className={`empty-state ${className}`}>
      {icon && (
        <div className="empty-state-icon text-2xl">
          {renderIcon(icon)}
        </div>
      )}
      <h3 className="text-base font-semibold text-white">{title}</h3>
      {description && (
        <p className="max-w-sm text-sm leading-relaxed text-slate-400">{description}</p>
      )}
      {label && actionHref ? (
        <Link href={actionHref}>
          <Button size="sm" className="bg-cyan-500 text-slate-950 hover:bg-cyan-400">
            {label}
          </Button>
        </Link>
      ) : label && handleClick ? (
        <Button size="sm" className="bg-cyan-500 text-slate-950 hover:bg-cyan-400" onClick={handleClick}>
          {label}
        </Button>
      ) : null}
    </div>
  );
}
