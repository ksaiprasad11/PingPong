import { Users } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { TeamMember, TeamStatus } from '@/types';

interface ProfileTeamPageProps {
  currentUser: TeamMember | null;
  members: TeamMember[];
  onRefreshTeam: () => void;
}

const statuses: TeamStatus[] = ['On-Call', 'Online', 'Investigating', 'Offline'];

function statusBadgeVariant(status: TeamStatus) {
  switch (status) {
    case 'On-Call':
      return 'destructive';
    case 'Investigating':
      return 'warning';
    case 'Online':
      return 'success';
    default:
      return 'secondary';
  }
}

export function ProfileTeamPage({
  currentUser,
  members,
  onRefreshTeam,
}: ProfileTeamPageProps) {
  const handleStatusChange = async (id: string, status: TeamStatus) => {
    await api.updateTeamStatus(id, status);
    onRefreshTeam();
  };

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="glass-panel rounded-2xl px-5 py-3.5">
        <h1 className="text-lg font-semibold text-foreground flex items-center gap-2">
          <Users className="h-5 w-5 text-primary" />
          Team Members &amp; Status
        </h1>
        <p className="text-xs text-muted-foreground">
          Startup on-call roster and live availability synced with PingPong
        </p>
      </div>

      {currentUser && (
        <Card className="glass-panel-strong">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <Avatar className="h-12 w-12">
                  <AvatarFallback>{currentUser.avatarInitials}</AvatarFallback>
                </Avatar>
                <div>
                  <CardTitle>{currentUser.name} (You)</CardTitle>
                  <CardDescription>
                    {currentUser.role} &bull; {currentUser.email}
                  </CardDescription>
                </div>
              </div>
              <Badge variant={statusBadgeVariant(currentUser.status)}>{currentUser.status}</Badge>
            </div>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">Current Focus: {currentUser.focus}</p>
            <div className="flex flex-wrap gap-1.5">
              {statuses.map((s) => (
                <Button
                  key={s}
                  size="sm"
                  variant={currentUser.status === s ? 'default' : 'outline'}
                  onClick={() => void handleStatusChange(currentUser.id, s)}
                >
                  {s}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {members
          .filter((m) => !m.isCurrentUser)
          .map((member) => (
            <Card key={member.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarFallback>{member.avatarInitials}</AvatarFallback>
                    </Avatar>
                    <div>
                      <CardTitle className="text-sm">{member.name}</CardTitle>
                      <CardDescription>{member.role}</CardDescription>
                    </div>
                  </div>
                  <Badge variant={statusBadgeVariant(member.status)}>{member.status}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-1 text-xs text-muted-foreground">
                <p>{member.focus}</p>
                <p className="text-[11px]">{member.email}</p>
              </CardContent>
            </Card>
          ))}
      </div>
    </div>
  );
}
