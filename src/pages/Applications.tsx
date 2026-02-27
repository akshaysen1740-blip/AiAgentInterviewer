import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getApplications, type Application } from "@/services/applicationService";

const statusColor: Record<string, string> = {
  "Under Review": "bg-secondary text-secondary-foreground",
  "Interview Scheduled": "bg-primary/10 text-primary",
  Shortlisted: "bg-accent/10 text-accent",
  Rejected: "bg-destructive/10 text-destructive",
};

const fallbackStatusClass = "bg-muted text-muted-foreground";

const formatCandidateName = (app: Application) => {
  return [app.firstName, app.middleName, app.lastName].filter(Boolean).join(" ").trim() || "-";
};

const formatDate = (value?: string) => {
  if (!value) {
    return "-";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString();
};

const getPosition = (app: Application) => {
  const appWithExtras = app as Application & { position?: string; jobTitle?: string; designation?: string };
  return appWithExtras.position || appWithExtras.jobTitle || appWithExtras.designation || app.jobId || "-";
};

const getStatus = (app: Application) => {
  const appWithExtras = app as Application & { status?: string };
  return appWithExtras.status || "Submitted";
};

const Applications = () => {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchApplications = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await getApplications();
        setApplications(data);
      } catch (err) {
        console.error("Error fetching applications:", err);
        setError("Failed to load applications.");
      } finally {
        setLoading(false);
      }
    };

    fetchApplications();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Application Details</h2>
        <p className="text-sm text-muted-foreground">Manage all candidate applications</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-card-foreground">All Applications</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading applications...</p>
          ) : error ? (
            <p className="text-sm text-destructive">{error}</p>
          ) : applications.length === 0 ? (
            <p className="text-sm text-muted-foreground">No applications found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="pb-3 font-medium">Candidate</th>
                    <th className="pb-3 font-medium">Position</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map((app) => {
                    const status = getStatus(app);
                    return (
                      <tr key={app.id} className="border-b last:border-0">
                        <td className="py-3 text-foreground">{formatCandidateName(app)}</td>
                        <td className="py-3 text-foreground">{getPosition(app)}</td>
                        <td className="py-3">
                          <Badge className={statusColor[status] || fallbackStatusClass}>{status}</Badge>
                        </td>
                        <td className="py-3 text-muted-foreground">{formatDate(app.createdAt)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Applications;
