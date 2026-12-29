import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useFileUpload } from "@/hooks/useFileUpload";
import { IMAGE_ACCEPT } from "@shared/image-upload";
import { PushNotificationSettings } from "@/components/PushNotificationSettings";
import { AccountLinkingPanel } from "@/components/AccountLinkingPanel";
import { Link } from "wouter";

export default function Settings() {
  const { user } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [email, setEmail] = useState("");
  const [notifyTips, setNotifyTips] = useState(true);
  const [notifyFollows, setNotifyFollows] = useState(true);
  const [notifyMessages, setNotifyMessages] = useState(true);
  const [notifySystem, setNotifySystem] = useState(true);
  const [privacyMode, setPrivacyMode] = useState(false);
  const [showOnlineStatus, setShowOnlineStatus] = useState(true);
  const [allowDMs, setAllowDMs] = useState(true);
  const [antiPhishingPhrase, setAntiPhishingPhrase] = useState("");
  const phraseQuery = trpc.trust.phrase.useQuery(undefined, { enabled: !!user });
  const setPhrase = trpc.trust.setPhrase.useMutation({
    onSuccess: () => toast.success("Anti-phishing phrase saved."),
    onError: (err) => toast.error(err.message),
  });

  const { upload, uploading, progress, error: uploadError } = useFileUpload();
  const utils = trpc.useUtils();

  const { data: profile } = trpc.user.profile.useQuery(
    { userId: user?.id || 0 },
    { enabled: !!user }
  );

  const updateProfile = trpc.user.updateProfile.useMutation({
    onSuccess: () => toast.success("Profile updated!"),
    onError: (err) => toast.error(err.message),
  });

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.name || "");
      setBio(profile.bio || "");
      setEmail(profile.email || "");
    }
  }, [profile]);

  useEffect(() => {
    if (phraseQuery.data?.phrase) setAntiPhishingPhrase(phraseQuery.data.phrase);
  }, [phraseQuery.data?.phrase]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const result = await upload(file);
      if (!result) {
        toast.error("Could not upload that profile photo. Use a JPEG, PNG, WEBP, GIF, or HEIC image.");
        return;
      }
      updateProfile.mutate({ avatar: result.url });
      await Promise.all([utils.auth.me.invalidate(), utils.user.profile.invalidate()]);
    } catch (err: any) {
      toast.error(err?.message || "Could not upload that profile photo.");
    }
  };

  const handleSaveProfile = () => {
    updateProfile.mutate({
      displayName,
      bio,
    });
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-background px-4 py-6 sm:p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Settings</h1>
          <p className="text-muted-foreground mt-1">Manage your account and preferences</p>
        </div>

        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 bg-card border border-border">
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
            <TabsTrigger value="privacy">Privacy</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
            <TabsTrigger value="wallet">Wallet</TabsTrigger>
          </TabsList>

          {/* Profile Tab */}
          <TabsContent value="profile" className="space-y-4">
            <Card className="bg-card/50 border-border">
              <CardHeader>
                <CardTitle>Profile Information</CardTitle>
                <CardDescription>Update your public profile details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Avatar */}
                <div className="flex items-center gap-4">
                  <div className="relative group">
                    <div className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-2xl font-bold overflow-hidden">
                      {profile?.avatar ? (
                        <img src={profile.avatar} alt="Avatar" className="w-full h-full object-cover" />
                      ) : (
                        displayName.charAt(0).toUpperCase() || "?"
                      )}
                    </div>
                    <label className="absolute inset-0 rounded-full bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center cursor-pointer transition-opacity">
                      <span className="text-xs text-white">Change</span>
                      <input
                        type="file"
                        accept={IMAGE_ACCEPT}
                        className="hidden"
                        onChange={handleAvatarUpload}
                        disabled={uploading}
                      />
                    </label>
                  </div>
                  <div>
                    <p className="font-medium">{displayName || "Anonymous"}</p>
                    <p className="text-sm text-muted-foreground">
                      {uploading ? `Uploading ${progress}%` : uploadError || "Click avatar to change"}
                    </p>
                  </div>
                </div>

                <Separator />

                {/* Fields */}
                <div className="grid gap-4">
                  <div>
                    <Label>Display Name</Label>
                    <Input
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Your display name"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label>Bio</Label>
                    <Textarea
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Tell people about yourself..."
                      className="mt-1"
                      rows={3}
                    />
                  </div>
                  <div>
                    <Label>Email</Label>
                    <Input
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="your@email.com"
                      className="mt-1"
                      disabled
                    />
                    <p className="text-xs text-muted-foreground mt-1">Sign in with email or PGP. Email can be used for login when it is linked to this account.</p>
                  </div>
                </div>

                <Button onClick={handleSaveProfile} disabled={updateProfile.isPending}>
                  {updateProfile.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </CardContent>
            </Card>

            {/* Account Stats */}
            <Card className="bg-card/50 border-border">
              <CardHeader>
                <CardTitle>Account Stats</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center p-3 rounded-lg bg-muted/30">
                    <p className="text-2xl font-bold text-purple-400">{profile?.level || 1}</p>
                    <p className="text-xs text-muted-foreground">Level</p>
                  </div>
                  <div className="text-center p-3 rounded-lg bg-muted/30">
                    <p className="text-2xl font-bold text-blue-400">{profile?.xp || 0}</p>
                    <p className="text-xs text-muted-foreground">XP</p>
                  </div>
                  <div className="text-center p-3 rounded-lg bg-muted/30">
                    <p className="text-2xl font-bold text-purple-400">{profile?.reputation || 0}</p>
                    <p className="text-xs text-muted-foreground">Reputation</p>
                  </div>
                  <div className="text-center p-3 rounded-lg bg-muted/30">
                    <p className="text-2xl font-bold text-amber-400">{profile?.followerCount || 0}</p>
                    <p className="text-xs text-muted-foreground">Followers</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications" className="space-y-4">
            <Card className="bg-card/50 border-border">
              <CardHeader>
                <CardTitle>Notification Preferences</CardTitle>
                <CardDescription>Choose what notifications you receive</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Tip Notifications</Label>
                    <p className="text-xs text-muted-foreground">When someone sends you a tip</p>
                  </div>
                  <Switch checked={notifyTips} onCheckedChange={setNotifyTips} />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Follow Notifications</Label>
                    <p className="text-xs text-muted-foreground">When someone follows you</p>
                  </div>
                  <Switch checked={notifyFollows} onCheckedChange={setNotifyFollows} />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Message Notifications</Label>
                    <p className="text-xs text-muted-foreground">When you receive a direct message</p>
                  </div>
                  <Switch checked={notifyMessages} onCheckedChange={setNotifyMessages} />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label>System Notifications</Label>
                    <p className="text-xs text-muted-foreground">Platform updates and announcements</p>
                  </div>
                  <Switch checked={notifySystem} onCheckedChange={setNotifySystem} />
                </div>
              </CardContent>
            </Card>
            <Card className="bg-card/50 border-border">
              <CardHeader>
                <CardTitle>Installable app & Web Push</CardTitle>
                <CardDescription>Enable device alerts for tips, DMs, calls, dating matches, and board replies.</CardDescription>
              </CardHeader>
              <CardContent>
                <PushNotificationSettings />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Privacy Tab */}
          <TabsContent value="privacy" className="space-y-4">
            <Card className="bg-card/50 border-border">
              <CardHeader>
                <CardTitle>Privacy Settings</CardTitle>
                <CardDescription>Control who can see your activity</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Privacy Mode</Label>
                    <p className="text-xs text-muted-foreground">Hide your activity from public feeds</p>
                  </div>
                  <Switch checked={privacyMode} onCheckedChange={setPrivacyMode} />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Show Online Status</Label>
                    <p className="text-xs text-muted-foreground">Let others see when you're online</p>
                  </div>
                  <Switch checked={showOnlineStatus} onCheckedChange={setShowOnlineStatus} />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Allow Direct Messages</Label>
                    <p className="text-xs text-muted-foreground">Let anyone send you messages</p>
                  </div>
                  <Switch checked={allowDMs} onCheckedChange={setAllowDMs} />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-card/50 border-border border-red-500/20">
              <CardHeader>
                <CardTitle className="text-red-400">Danger Zone</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Delete Account</p>
                    <p className="text-xs text-muted-foreground">Permanently delete your account and all data</p>
                  </div>
                  <Button variant="outline" size="sm" className="text-red-400 border-red-400/50 hover:bg-red-500/10">
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Security Tab */}
          <TabsContent value="security" className="space-y-4">
            <AccountLinkingPanel />
            <Card className="bg-card/50 border-border">
              <CardHeader>
                <CardTitle>Personal anti-phishing phrase</CardTitle>
                <CardDescription>Shown on the login challenge card so you can recognize the authentic site.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Input value={antiPhishingPhrase} onChange={(e) => setAntiPhishingPhrase(e.target.value)} placeholder="amber circuit lantern" />
                <Button onClick={() => setPhrase.mutate({ phrase: antiPhishingPhrase })} disabled={antiPhishingPhrase.trim().length < 3}>
                  Save phrase
                </Button>
              </CardContent>
            </Card>
            <Card className="bg-card/50 border-border">
              <CardHeader>
                <CardTitle>Security</CardTitle>
                <CardDescription>Protect your account</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <Label>Two-Factor Authentication</Label>
                    <p className="text-xs text-muted-foreground">Email accounts can enable an authenticator app. PGP private keys stay in the browser.</p>
                  </div>
                  <Link href="/2fa" className="text-sm text-cyan-300 underline">Set up 2FA</Link>
                </div>
                <Separator />
                <div>
                  <Label>Active Sessions</Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    Device session history is unpublished. This page does not invent a browser, operating system, or last-active time.
                  </p>
                </div>
                <Separator />
                <div>
                  <Label>Login History</Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    Login history is unpublished. This page does not invent a last-login date or device.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Wallet Tab */}
          <TabsContent value="wallet" className="space-y-4">
            <Card className="bg-card/50 border-border">
              <CardHeader>
                <CardTitle>Wallet Settings</CardTitle>
                <CardDescription>Wallet custody and staking stay disabled in this preview</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 rounded-lg bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/20">
                  <p className="text-sm text-muted-foreground">Wallet Address</p>
                  <p className="font-mono text-sm mt-1 break-all">Unpublished</p>
                </div>
                <Separator />
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <Label>Auto-stake Rewards</Label>
                    <p className="text-xs text-muted-foreground">Staking rewards stay disabled while financial features are off.</p>
                  </div>
                  <Badge variant="outline">Disabled</Badge>
                </div>
                <Separator />
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <Label>Transaction Notifications</Label>
                    <p className="text-xs text-muted-foreground">Wallet activity alerts stay unpublished until custody is connected.</p>
                  </div>
                  <Badge variant="outline">Unpublished</Badge>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
