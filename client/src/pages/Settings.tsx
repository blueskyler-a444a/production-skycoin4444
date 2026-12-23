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

export default function Settings() {
  const { user } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [email, setEmail] = useState("");
  const [notifyTips, setNotifyTips] = useState(true);
  const [notifyActivity, setNotifyActivity] = useState(true);
  const [notifyFollows, setNotifyFollows] = useState(true);
  const [notifyMessages, setNotifyMessages] = useState(true);
  const [notifySystem, setNotifySystem] = useState(true);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [privacyMode, setPrivacyMode] = useState(false);
  const [showOnlineStatus, setShowOnlineStatus] = useState(true);
  const [allowDMs, setAllowDMs] = useState(true);

  const { upload, uploading } = useFileUpload();

  const { data: profile } = trpc.user.profile.useQuery(
    { userId: user?.id || 0 },
    { enabled: !!user }
  );

  const { data: preferences } = trpc.user.getPreferences.useQuery(undefined, { enabled: !!user });
  const utils = trpc.useUtils();
  const savePreferences = trpc.user.updatePreferences.useMutation({
    onSuccess: (saved) => {
      setNotifyTips(saved.notifyTips);
      setNotifyActivity(saved.notifyActivity);
      setNotifyFollows(saved.notifyFollows);
      setNotifyMessages(saved.notifyMessages);
      setNotifySystem(saved.notifySystem);
      setPrivacyMode(saved.privacyMode);
      setShowOnlineStatus(saved.showOnlineStatus);
      setAllowDMs(saved.allowDMs);
      utils.user.getPreferences.invalidate();
      toast.success("Preferences saved.");
    },
    onError: (error) => {
      utils.user.getPreferences.invalidate();
      toast.error("Could not save preferences: " + error.message);
    },
  });
  const changePreference = (key: "notifyTips" | "notifyActivity" | "notifyFollows" | "notifyMessages" | "notifySystem" | "privacyMode" | "showOnlineStatus" | "allowDMs", value: boolean) => {
    savePreferences.mutate({ [key]: value });
  };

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
    if (!preferences) return;
    setNotifyTips(preferences.notifyTips);
    setNotifyActivity(preferences.notifyActivity);
    setNotifyFollows(preferences.notifyFollows);
    setNotifyMessages(preferences.notifyMessages);
    setNotifySystem(preferences.notifySystem);
    setPrivacyMode(preferences.privacyMode);
    setShowOnlineStatus(preferences.showOnlineStatus);
    setAllowDMs(preferences.allowDMs);
  }, [preferences]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const result = await upload(file);
    if (result) {
      updateProfile.mutate({ avatar: result.url });
    }
  };

  const handleSaveProfile = () => {
    updateProfile.mutate({
      displayName,
      bio,
    });
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Settings</h1>
          <p className="text-muted-foreground mt-1">Manage your account and preferences</p>
        </div>

        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList className="bg-card border border-border">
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
                        accept="image/*"
                        className="hidden"
                        onChange={handleAvatarUpload}
                        disabled={uploading}
                      />
                    </label>
                  </div>
                  <div>
                    <p className="font-medium">{displayName || "Anonymous"}</p>
                    <p className="text-sm text-muted-foreground">
                      {uploading ? "Uploading..." : "Click avatar to change"}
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
                    <p className="text-xs text-muted-foreground mt-1">Email is managed by your OAuth provider</p>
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
                <CardDescription>Notification preferences are saved to your account. Delivery filtering is being connected separately.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Tip Notifications</Label>
                    <p className="text-xs text-muted-foreground">When someone sends you a tip</p>
                  </div>
                  <Switch checked={notifyTips} onCheckedChange={(value) => changePreference("notifyTips", value)} />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Activity Notifications</Label>
                    <p className="text-xs text-muted-foreground">Likes, comments, mentions, and reposts</p>
                  </div>
                  <Switch checked={notifyActivity} onCheckedChange={(value) => changePreference("notifyActivity", value)} />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Follow Notifications</Label>
                    <p className="text-xs text-muted-foreground">When someone follows you</p>
                  </div>
                  <Switch checked={notifyFollows} onCheckedChange={(value) => changePreference("notifyFollows", value)} />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Message Notifications</Label>
                    <p className="text-xs text-muted-foreground">When you receive a direct message</p>
                  </div>
                  <Switch checked={notifyMessages} onCheckedChange={(value) => changePreference("notifyMessages", value)} />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label>System Notifications</Label>
                    <p className="text-xs text-muted-foreground">Platform updates and announcements</p>
                  </div>
                  <Switch checked={notifySystem} onCheckedChange={(value) => changePreference("notifySystem", value)} />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Privacy Tab */}
          <TabsContent value="privacy" className="space-y-4">
            <Card className="bg-card/50 border-border">
              <CardHeader>
                <CardTitle>Privacy Settings</CardTitle>
                <CardDescription>Privacy preferences are saved to your account. Server-side feed visibility, presence and DM enforcement are being connected separately.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Privacy Mode</Label>
                    <p className="text-xs text-muted-foreground">Hide your activity from public feeds</p>
                  </div>
                  <Switch checked={privacyMode} onCheckedChange={(value) => changePreference("privacyMode", value)} />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Show Online Status</Label>
                    <p className="text-xs text-muted-foreground">Let others see when you're online</p>
                  </div>
                  <Switch checked={showOnlineStatus} onCheckedChange={(value) => changePreference("showOnlineStatus", value)} />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Allow Direct Messages</Label>
                    <p className="text-xs text-muted-foreground">Let anyone send you messages</p>
                  </div>
                  <Switch checked={allowDMs} onCheckedChange={(value) => changePreference("allowDMs", value)} />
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
            <Card className="bg-card/50 border-border">
              <CardHeader>
                <CardTitle>Security</CardTitle>
                <CardDescription>Security integrations are not connected. Do not treat these controls or device details as active account protections.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Two-Factor Authentication (not connected)</Label>
                    <p className="text-xs text-muted-foreground">Add an extra layer of security</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {twoFactorEnabled && <Badge variant="outline">Unavailable</Badge>}
                    <Switch checked={false} disabled aria-label="Two-factor authentication is not available" />
                  </div>
                </div>
                <Separator />
                <div>
                  <Label>Session management (not connected)</Label>
                  <div className="mt-2 space-y-2">
                    <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                      <div>
                        <p className="text-sm font-medium">Session details unavailable</p>
                        <p className="text-xs text-muted-foreground">A verified device/session inventory is not connected.</p>
                      </div>
                      <Badge className="bg-purple-600/20 text-purple-400">Active</Badge>
                    </div>
                  </div>
                </div>
                <Separator />
                <div>
                  <Label>Login History (not connected)</Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    Verified login history is not available yet.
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
                <CardDescription>Manage your SKY444 wallet</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 rounded-lg bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/20">
                  <p className="text-sm text-muted-foreground">Wallet Address</p>
                  <p className="font-mono text-sm mt-1 break-all">
                    {user?.id ? `0x${user.id.toString(16).padStart(40, '0')}` : "Not connected"}
                  </p>
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Auto-stake Rewards</Label>
                    <p className="text-xs text-muted-foreground">Automatically stake earned tokens</p>
                  </div>
                  <Switch />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Transaction Notifications</Label>
                    <p className="text-xs text-muted-foreground">Get notified for all wallet activity</p>
                  </div>
                  <Switch defaultChecked />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
