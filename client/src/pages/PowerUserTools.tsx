/**
 * PowerUserTools — Unhidden Mode: Power User Toolkit
 * Keyboard shortcuts, bulk actions, data export, advanced filters, dev tools
 */
import { Link } from "wouter";
import {
  Wrench, ArrowLeft, Keyboard, Download, Zap, ChevronRight,
  Copy, Settings, Shield, Activity
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { SimulatedPreviewBanner } from "@/components/SimulatedPreviewBanner";

const KEYBOARD_SHORTCUTS = [
  { category: "Navigation",  shortcuts: [
    { keys: ["G", "H"],   action: "Go to Home"          },
    { keys: ["G", "F"],   action: "Go to Feed"          },
    { keys: ["G", "W"],   action: "Go to Wallet"        },
    { keys: ["G", "P"],   action: "Go to Profile"       },
    { keys: ["G", "S"],   action: "Go to Settings"      },
    { keys: ["/"],         action: "Focus search"        },
    { keys: ["?"],         action: "Show shortcuts"      },
  ]},
  { category: "Actions",     shortcuts: [
    { keys: ["N"],         action: "New post"            },
    { keys: ["C"],         action: "Compose DM"          },
    { keys: ["L"],         action: "Like focused post"   },
    { keys: ["R"],         action: "Reply to post"       },
    { keys: ["B"],         action: "Bookmark post"       },
    { keys: ["Shift","S"], action: "Share post"          },
  ]},
  { category: "OS Shell",    shortcuts: [
    { keys: ["Ctrl","K"],  action: "Open command bar"   },
    { keys: ["Ctrl","M"],  action: "Toggle mic"         },
    { keys: ["Esc"],       action: "Close overlay"      },
    { keys: ["Tab"],       action: "Switch shell mode"  },
  ]},
];

export default function PowerUserTools() {
  const { data: me } = trpc.auth.me.useQuery();

  const copyUID = () => {
    if (me?.id) {
      navigator.clipboard.writeText(String(me.id));
      toast.success("User ID copied");
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-background text-foreground">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/90 backdrop-blur border-b border-border px-4 py-3 flex items-center gap-3">
        <Link href="/unhidden">
          <button className="p-1.5 rounded-lg hover:bg-secondary transition-colors" aria-label="Back to unhidden mode">
            <ArrowLeft className="w-4 h-4" />
          </button>
        </Link>
        <div className="flex-1">
          <h1 className="font-bold text-sm flex items-center gap-2">
            <Wrench className="w-4 h-4 text-orange-400" />
            Power User Tools
          </h1>
          <p className="text-xs text-muted-foreground">Shortcuts and unpublished export or flag controls</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        <SimulatedPreviewBanner feature="Power user tools" />
        {/* User Info Card */}
        {me && (
          <div className="bg-secondary/20 border border-border/50 rounded-xl p-4 flex items-center justify-between">
            <div>
              <p className="font-semibold">{me.name}</p>
              <p className="text-xs text-muted-foreground">@{me.username} · {me.role}</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="text-right">
                <p className="text-xs text-muted-foreground">User ID</p>
                <p className="text-xs font-mono text-foreground">{me.id}</p>
              </div>
              <button onClick={copyUID} className="p-1.5 rounded-lg hover:bg-secondary transition-colors" aria-label="Copy user ID">
                <Copy className="w-3.5 h-3.5 text-muted-foreground" />
              </button>
            </div>
          </div>
        )}

        {/* Keyboard Shortcuts */}
        <div className="bg-secondary/20 border border-border/50 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-border/50 flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-muted-foreground" />
            <h2 className="font-semibold text-sm">Keyboard Shortcuts</h2>
          </div>
          <div className="divide-y divide-border/30">
            {KEYBOARD_SHORTCUTS.map(cat => (
              <div key={cat.category} className="px-4 py-3">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{cat.category}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {cat.shortcuts.map(sc => (
                    <div key={sc.action} className="flex items-center justify-between py-1">
                      <span className="text-xs text-foreground/80">{sc.action}</span>
                      <div className="flex items-center gap-0.5">
                        {sc.keys.map((k, i) => (
                          <span key={i} className="px-1.5 py-0.5 bg-secondary border border-border rounded text-xs font-mono">{k}</span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Feature Flags */}
        <div className="bg-secondary/20 border border-border/50 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-border/50 flex items-center gap-2">
            <Settings className="w-4 h-4 text-muted-foreground" />
            <h2 className="font-semibold text-sm">Feature Flags</h2>
          </div>
          <div className="px-4 py-4">
            <p className="text-sm text-muted-foreground">Feature flags are unpublished. This page does not enable encryption, world simulation, NFT minting, or other experimental switches.</p>
          </div>
        </div>

        {/* Data Export */}
        <div className="bg-secondary/20 border border-border/50 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-border/50 flex items-center gap-2">
            <Download className="w-4 h-4 text-muted-foreground" />
            <h2 className="font-semibold text-sm">Data Export</h2>
          </div>
          <div className="px-4 py-4 space-y-3">
            <p className="text-sm text-muted-foreground">Account export is unpublished. This page does not download posts, followers, transactions, staking positions, chat history, or referral records.</p>
            <button disabled className="w-full py-2 bg-primary/40 text-primary-foreground rounded-lg text-sm font-medium opacity-60 cursor-not-allowed flex items-center justify-center gap-2">
              <Download className="w-4 h-4" />
              Export unpublished
            </button>
          </div>
        </div>

        {/* Quick Links to other power tools */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: "System Observability", path: "/system-observability", icon: Activity  },
            { label: "Automation Engine",     path: "/automation-engine",    icon: Zap       },
            { label: "Security Dashboard",    path: "/security-dashboard",   icon: Shield    },
            { label: "Unhidden Mode",         path: "/unhidden",             icon: Wrench    },
          ].map(link => {
            const Icon = link.icon;
            return (
              <Link key={link.path} href={link.path}>
                <div className="flex items-center justify-between p-3 bg-secondary/30 border border-border/50 rounded-xl hover:bg-secondary/50 transition-colors cursor-pointer">
                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4 text-primary" />
                    <span className="text-sm">{link.label}</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
