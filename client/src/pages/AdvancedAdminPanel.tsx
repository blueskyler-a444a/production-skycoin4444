import React, { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Users, Shield, Zap, AlertCircle, BarChart3, Settings, Ban, CheckCircle } from 'lucide-react';

export default function AdvancedAdminPanel() {
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [filterRole, setFilterRole] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [reportStatus, setReportStatus] = useState<'pending' | 'reviewed' | 'actioned' | 'dismissed' | 'all'>('pending');
  const [moderationMessage, setModerationMessage] = useState<string | null>(null);
  const [appealNotes, setAppealNotes] = useState<Record<number, string>>({});
  const utils = trpc.useUtils();
  const reportsQuery = trpc.admin.contentReportQueue.useQuery({
    status: reportStatus === 'all' ? undefined : reportStatus,
    limit: 100,
  });
  const appealsQuery = trpc.admin.moderationAppeals.useQuery({ limit: 100 });
  const reviewAppeal = trpc.admin.reviewModerationAppeal.useMutation({
    onSuccess: async (result) => {
      setModerationMessage(result.success ? 'Appeal decision saved.' : result.error || 'Appeal decision could not be saved.');
      await Promise.all([appealsQuery.refetch(), reportsQuery.refetch()]);
    },
    onError: (error) => setModerationMessage(error.message || 'Appeal decision could not be saved.'),
  });
  const reviewReport = trpc.admin.reviewContentReport.useMutation({
    onSuccess: async (result) => {
      setModerationMessage(result.success ? 'Report review saved.' : result.error || 'Review could not be saved.');
      await utils.admin.contentReportQueue.invalidate();
    },
    onError: (error) => setModerationMessage(error.message || 'Review could not be saved.'),
  });

  const users = [
    { id: '1', name: 'Alice Johnson', email: 'alice@example.com', role: 'admin', status: 'active', joinDate: '2024-01-15', lastActive: '2 hours ago' },
    { id: '2', name: 'Bob Smith', email: 'bob@example.com', role: 'moderator', status: 'active', joinDate: '2024-02-20', lastActive: '30 mins ago' },
    { id: '3', name: 'Carol White', email: 'carol@example.com', role: 'user', status: 'suspended', joinDate: '2024-03-10', lastActive: '5 days ago' },
    { id: '4', name: 'David Brown', email: 'david@example.com', role: 'user', status: 'active', joinDate: '2024-04-05', lastActive: '1 hour ago' },
    { id: '5', name: 'Eve Davis', email: 'eve@example.com', role: 'moderator', status: 'active', joinDate: '2024-05-12', lastActive: '15 mins ago' },
  ];

  const systemMetrics = [
    { label: 'Total Users', value: 'Not connected', change: 'Live data required', icon: Users },
    { label: 'Active Sessions', value: 'Not connected', change: 'Live data required', icon: Zap },
    { label: 'Flagged Content', value: 'Not connected', change: 'Moderation feed required', icon: AlertCircle },
    { label: 'Suspended Accounts', value: 'Not connected', change: 'Live data required', icon: Ban },
  ];

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">Admin Control Panel</h1>
          <p className="text-muted-foreground">Admin interface preview. Sample records are not live user or moderation data.</p>
        </div>

        {/* System Metrics */}
        <div className="grid md:grid-cols-4 gap-4">
          {systemMetrics.map((metric, idx) => {
            const Icon = metric.icon;
            return (
              <Card key={idx} className="bg-card border-border">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">{metric.label}</p>
                      <p className="text-2xl font-bold text-foreground mt-1">{metric.value}</p>
                      <p className="text-xs text-green-500 mt-1">{metric.change}</p>
                    </div>
                    <Icon className="w-8 h-8 text-purple-500 opacity-50" />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Main Controls */}
        <Tabs defaultValue="users" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="users">User Management</TabsTrigger>
            <TabsTrigger value="moderation">Content Moderation</TabsTrigger>
            <TabsTrigger value="settings">Platform Settings</TabsTrigger>
          </TabsList>

          {/* User Management */}
          <TabsContent value="users" className="space-y-4">
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle>User Management</CardTitle>
                <CardDescription>Manage user accounts, roles, and permissions</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Filters */}
                <div className="flex gap-4 mb-4">
                  <Input
                    placeholder="Search users..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="flex-1 bg-muted border-border"
                  />
                  <Select value={filterRole} onValueChange={setFilterRole}>
                    <SelectTrigger className="w-40 bg-muted border-border">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Roles</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="moderator">Moderator</SelectItem>
                      <SelectItem value="user">User</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* User Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b border-border">
                      <tr>
                        <th className="text-left py-3 px-4 text-muted-foreground font-medium">User</th>
                        <th className="text-left py-3 px-4 text-muted-foreground font-medium">Role</th>
                        <th className="text-left py-3 px-4 text-muted-foreground font-medium">Status</th>
                        <th className="text-left py-3 px-4 text-muted-foreground font-medium">Joined</th>
                        <th className="text-left py-3 px-4 text-muted-foreground font-medium">Last Active</th>
                        <th className="text-left py-3 px-4 text-muted-foreground font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((user) => (
                        <tr key={user.id} className="border-b border-border hover:bg-muted/50">
                          <td className="py-3 px-4">
                            <div>
                              <p className="font-medium text-foreground">{user.name}</p>
                              <p className="text-xs text-muted-foreground">{user.email}</p>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <Badge className={
                              user.role === 'admin' ? 'bg-red-600' :
                              user.role === 'moderator' ? 'bg-blue-600' :
                              'bg-gray-600'
                            }>
                              {user.role}
                            </Badge>
                          </td>
                          <td className="py-3 px-4">
                            <Badge className={
                              user.status === 'active' ? 'bg-green-600' :
                              'bg-yellow-600'
                            }>
                              {user.status}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-muted-foreground">{user.joinDate}</td>
                          <td className="py-3 px-4 text-muted-foreground">{user.lastActive}</td>
                          <td className="py-3 px-4">
                            <div className="flex gap-2">
                              <Button size="sm" variant="outline">Edit</Button>
                              <Button size="sm" variant="destructive">Suspend</Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Content Moderation */}
          <TabsContent value="moderation" className="space-y-4">
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle>Content Moderation Queue</CardTitle>
                <CardDescription>Review and take action on flagged content</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  <Select value={reportStatus} onValueChange={(value) => setReportStatus(value as typeof reportStatus)}>
                    <SelectTrigger className="w-48 bg-muted border-border"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="reviewed">Reviewed</SelectItem>
                      <SelectItem value="actioned">Actioned</SelectItem>
                      <SelectItem value="dismissed">Dismissed</SelectItem>
                      <SelectItem value="all">All statuses</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button size="sm" variant="outline" onClick={() => reportsQuery.refetch()} disabled={reportsQuery.isFetching}>Refresh queue</Button>
                </div>
                {moderationMessage && <p role="status" className="text-sm text-muted-foreground">{moderationMessage}</p>}
                {reportsQuery.isLoading ? (
                  <p className="text-sm text-muted-foreground">Loading reports…</p>
                ) : reportsQuery.isError ? (
                  <p role="alert" className="text-sm text-destructive">Could not load moderation reports: {reportsQuery.error.message}</p>
                ) : reportsQuery.data?.length ? (
                  <div className="space-y-3">
                    {reportsQuery.data.map((report) => (
                      <div key={report.id} className="border border-border rounded-lg p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Badge>{report.reason.replaceAll('_', ' ')}</Badge>
                            <span className="text-xs text-muted-foreground">Report #{report.id} · Post #{report.postId ?? 'n/a'}</span>
                          </div>
                          <Badge variant={report.status === 'pending' ? 'destructive' : 'secondary'}>{report.status}</Badge>
                        </div>
                        {report.details && <p className="text-sm text-foreground whitespace-pre-wrap">{report.details}</p>}
                        <p className="text-xs text-muted-foreground">Reporter ID: {report.reporterId} · Target user ID: {report.targetUserId ?? 'n/a'} · {report.createdAt ? new Date(report.createdAt).toLocaleString() : 'Date unavailable'}</p>
                        {report.status === 'pending' && (
                          <div className="flex flex-wrap gap-2">
                            <Button size="sm" variant="outline" disabled={reviewReport.isPending} onClick={() => reviewReport.mutate({ reportId: report.id, action: 'approve' })}>Approve / close</Button>
                            <Button size="sm" variant="destructive" disabled={reviewReport.isPending || !report.postId} onClick={() => reviewReport.mutate({ reportId: report.id, action: 'remove' })}>Remove post</Button>
                            <Button size="sm" variant="ghost" disabled={reviewReport.isPending} onClick={() => reviewReport.mutate({ reportId: report.id, action: 'dismiss' })}>Dismiss report</Button>
                          </div>
                        )}
                        {report.reviewedBy && <p className="text-xs text-muted-foreground">Reviewed by moderator #{report.reviewedBy}{report.reviewedAt ? ` · ${new Date(report.reviewedAt).toLocaleString()}` : ''}</p>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No reports in this view.</p>
                )}
                <div className="border-t border-border pt-4 space-y-3">
                  <div><h3 className="font-semibold">Moderation appeals</h3><p className="text-xs text-muted-foreground">Review requests from authors whose removed posts have preserved snapshots.</p></div>
                  {appealsQuery.isLoading ? <p className="text-sm text-muted-foreground">Loading appeals…</p> : appealsQuery.isError ? <p role="alert" className="text-sm text-destructive">Appeals could not be loaded: {appealsQuery.error.message}</p> : (appealsQuery.data || []).length === 0 ? <p className="text-sm text-muted-foreground">No appeals submitted.</p> : (appealsQuery.data || []).map((appeal) => <div key={appeal.id} className="rounded-lg border border-border p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-medium">Appeal #{appeal.id} · Post #{appeal.postId} · Member #{appeal.appellantId}</span><Badge variant={appeal.status === 'pending' ? 'destructive' : 'secondary'}>{appeal.status}</Badge></div>
                    <p className="text-sm whitespace-pre-wrap">{appeal.reason}</p>
                    {appeal.status === 'pending' && <><Input value={appealNotes[appeal.id] || ''} onChange={(event) => setAppealNotes((current) => ({ ...current, [appeal.id]: event.target.value }))} placeholder="Optional reviewer notes" maxLength={2000} /><div className="flex gap-2"><Button size="sm" disabled={reviewAppeal.isPending} onClick={() => reviewAppeal.mutate({ appealId: appeal.id, decision: 'approved', notes: appealNotes[appeal.id] })}>Approve and restore</Button><Button size="sm" variant="destructive" disabled={reviewAppeal.isPending} onClick={() => reviewAppeal.mutate({ appealId: appeal.id, decision: 'rejected', notes: appealNotes[appeal.id] })}>Reject appeal</Button></div></>}
                    {appeal.reviewedBy && <p className="text-xs text-muted-foreground">Reviewed by moderator #{appeal.reviewedBy}{appeal.reviewedAt ? ` · ${new Date(appeal.reviewedAt).toLocaleString()}` : ''}</p>}
                  </div>)}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Platform Settings */}
          <TabsContent value="settings" className="space-y-4">
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle>Platform Settings</CardTitle>
                <CardDescription>Configure global platform settings and policies</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="border border-border rounded-lg p-4">
                    <h3 className="font-medium text-foreground mb-2">Maintenance Mode</h3>
                    <p className="text-sm text-muted-foreground mb-3">Enable maintenance mode to temporarily disable user access</p>
                    <Button variant="outline">Enable Maintenance Mode</Button>
                  </div>

                  <div className="border border-border rounded-lg p-4">
                    <h3 className="font-medium text-foreground mb-2">Rate Limiting</h3>
                    <p className="text-sm text-muted-foreground mb-3">Configure API rate limits and request throttling</p>
                    <div className="space-y-2">
                      <div>
                        <label className="text-sm text-muted-foreground">Requests per minute</label>
                        <Input type="number" defaultValue="100" className="bg-muted border-border mt-1" />
                      </div>
                      <Button className="bg-purple-600 hover:bg-purple-700">Save Settings</Button>
                    </div>
                  </div>

                  <div className="border border-border rounded-lg p-4">
                    <h3 className="font-medium text-foreground mb-2">Security Policies</h3>
                    <p className="text-sm text-muted-foreground mb-3">Manage security policies and access controls</p>
                    <Button variant="outline">Configure Security Policies</Button>
                  </div>

                  <div className="border border-border rounded-lg p-4">
                    <h3 className="font-medium text-foreground mb-2">Backup & Recovery</h3>
                    <p className="text-sm text-muted-foreground mb-3">Manage database backups and disaster recovery</p>
                    <div className="flex gap-2">
                      <Button variant="outline">Create Backup</Button>
                      <Button variant="outline">Restore Backup</Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
