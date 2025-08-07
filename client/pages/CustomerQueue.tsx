import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Scissors,
  ArrowLeft,
  Clock,
  Users,
  MapPin,
  CheckCircle,
  AlertCircle,
  LogOut,
  User,
  Loader2
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { queueAPI, QueueEntry, Barbershop, Service } from "@/lib/api";

export default function CustomerQueue() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { barbershop, service } = location.state as { barbershop: Barbershop; service: Service } || {};

  const [queueEntry, setQueueEntry] = useState<QueueEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [joiningQueue, setJoiningQueue] = useState(false);
  const [leavingQueue, setLeavingQueue] = useState(false);

  // Check if user is already in queue or join queue
  useEffect(() => {
    const initializeQueue = async () => {
      try {
        setLoading(true);

        // Check if user is already in a queue
        const statusResponse = await queueAPI.getMyStatus();

        if (statusResponse.queueEntry) {
          setQueueEntry(statusResponse.queueEntry);
        } else if (barbershop && service) {
          // Join the queue
          setJoiningQueue(true);
          const joinResponse = await queueAPI.joinQueue(barbershop._id, service._id);
          setQueueEntry(joinResponse.queueEntry);
          setJoiningQueue(false);
        } else {
          // No queue entry and no barbershop/service provided
          navigate("/customer/dashboard");
          return;
        }
      } catch (error: any) {
        setError(error.message || "Failed to load queue status");
      } finally {
        setLoading(false);
        setJoiningQueue(false);
      }
    };

    initializeQueue();
  }, [barbershop, service, navigate]);

  // Simulate queue position updates
  useEffect(() => {
    if (!queueEntry || queueEntry.status === 'completed' || queueEntry.status === 'cancelled') return;

    const interval = setInterval(async () => {
      try {
        const statusResponse = await queueAPI.getMyStatus();
        if (statusResponse.queueEntry) {
          setQueueEntry(statusResponse.queueEntry);
        }
      } catch (error) {
        console.error("Failed to update queue status:", error);
      }
    }, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }, [queueEntry]);

  const handleLeaveQueue = async () => {
    try {
      setLeavingQueue(true);
      await queueAPI.leaveQueue();
      setQueueEntry(null);
      setTimeout(() => {
        navigate("/customer/dashboard");
      }, 1000);
    } catch (error: any) {
      setError(error.message || "Failed to leave queue");
      setLeavingQueue(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md text-center">
          <CardContent className="p-8">
            <Loader2 className="h-16 w-16 text-blue-500 mx-auto mb-4 animate-spin" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              {joiningQueue ? "Joining Queue..." : "Loading..."}
            </h2>
            <p className="text-gray-600">Please wait while we process your request</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // No queue entry (left queue or completed)
  if (!queueEntry || queueEntry.status === 'cancelled' || queueEntry.status === 'completed') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md text-center">
          <CardContent className="p-8">
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              {queueEntry?.status === 'completed' ? 'Service Completed' : 'Left Queue'}
            </h2>
            <p className="text-gray-600 mb-6">
              {queueEntry?.status === 'completed'
                ? 'Thank you for using BarberQueue!'
                : 'You have successfully left the queue'
              }
            </p>
            <Link to="/customer/dashboard">
              <Button className="w-full bg-blue-600 hover:bg-blue-700">
                Find Another Barbershop
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/customer/dashboard" className="flex items-center space-x-2 text-gray-600 hover:text-gray-900">
            <ArrowLeft className="h-5 w-5" />
            <span>Back to Dashboard</span>
          </Link>
          <div className="flex items-center space-x-2">
            <Scissors className="h-8 w-8 text-blue-600" />
            <span className="text-2xl font-bold text-gray-900">BarberQueue</span>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 text-gray-600">
              <User className="h-5 w-5" />
              <span>{user?.profile.firstName} {user?.profile.lastName}</span>
            </div>
            <Button variant="ghost" onClick={handleLogout} className="text-gray-600">
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          {/* Error Alert */}
          {error && (
            <Alert variant="destructive" className="mb-6">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {queueEntry.status === 'in_progress' || queueEntry.currentPosition === 1 ? (
            // Customer's Turn
            <Card className="border-green-200 shadow-lg">
              <CardHeader className="text-center pb-6">
                <div className="mx-auto mb-4 w-20 h-20 bg-green-100 rounded-full flex items-center justify-center">
                  <CheckCircle className="h-12 w-12 text-green-600" />
                </div>
                <CardTitle className="text-3xl text-green-600">It's Your Turn!</CardTitle>
                <CardDescription className="text-lg">
                  Head to {queueEntry.barbershop.name} now
                </CardDescription>
              </CardHeader>
              <CardContent className="text-center space-y-6">
                <div className="bg-green-50 rounded-lg p-6">
                  <h3 className="font-semibold text-gray-900 mb-2">You're ready to go!</h3>
                  <p className="text-gray-600">
                    The barber is ready for you. Please head to the shop now.
                  </p>
                </div>
                <div className="flex gap-4">
                  <Button className="flex-1 bg-green-600 hover:bg-green-700">
                    <MapPin className="h-4 w-4 mr-2" />
                    Get Directions
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleLeaveQueue}
                    disabled={leavingQueue}
                    className="flex-1"
                  >
                    {leavingQueue ? "Leaving..." : "Mark as Complete"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            // In Queue
            <Card className="shadow-lg">
              <CardHeader className="text-center pb-6">
                <Badge className={`mx-auto mb-4 px-4 py-2 ${
                  queueEntry.status === 'pending'
                    ? 'bg-orange-100 text-orange-800'
                    : 'bg-blue-100 text-blue-800'
                }`}>
                  {queueEntry.status === 'pending' ? 'Pending Approval' : 'In Queue'}
                </Badge>
                <CardTitle className="text-3xl text-gray-900">
                  {queueEntry.status === 'pending' ? 'Waiting for Approval' : 'You\'re in Queue'}
                </CardTitle>
                <CardDescription className="text-lg">
                  {queueEntry.barbershop.name} - {queueEntry.service.name}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-8">
                {/* Position Card */}
                <div className="bg-blue-50 rounded-lg p-6 text-center">
                  <div className="text-4xl font-bold text-blue-600 mb-2">
                    #{queueEntry.currentPosition || queueEntry.position}
                  </div>
                  <p className="text-gray-600">Your position in queue</p>
                </div>

                {/* Service Info */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="font-semibold text-gray-900 mb-2">Service Details</h4>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">{queueEntry.service.name}</span>
                    <span className="font-semibold">${queueEntry.service.price}</span>
                  </div>
                  <div className="flex justify-between items-center mt-1">
                    <span className="text-gray-600">Duration</span>
                    <span className="text-gray-900">{queueEntry.service.duration} min</span>
                  </div>
                </div>

                {/* Estimated Time */}
                <div className="text-center">
                  <div className="flex items-center justify-center mb-3">
                    <Clock className="h-5 w-5 text-gray-400 mr-2" />
                    <span className="text-lg font-semibold text-gray-900">
                      Estimated wait: {queueEntry.estimatedWaitTime || 0} minutes
                    </span>
                  </div>
                  <Progress value={Math.max(0, 100 - (queueEntry.estimatedWaitTime || 0))} className="w-full" />
                </div>

                {/* Queue Stats */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 rounded-lg p-4 text-center">
                    <Users className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-gray-900">{Math.max(0, (queueEntry.currentPosition || queueEntry.position) - 1)}</div>
                    <div className="text-sm text-gray-600">People ahead</div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4 text-center">
                    <Clock className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-gray-900">{queueEntry.estimatedWaitTime || 0}</div>
                    <div className="text-sm text-gray-600">Minutes left</div>
                  </div>
                </div>

                {/* Status Update */}
                <div className="flex items-start space-x-3 p-4 bg-amber-50 rounded-lg">
                  <AlertCircle className="h-5 w-5 text-amber-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-amber-800">
                      {queueEntry.status === 'pending' ? 'Waiting for approval' : 'Stay nearby'}
                    </p>
                    <p className="text-sm text-amber-700">
                      {queueEntry.status === 'pending'
                        ? 'The barber will review your request shortly.'
                        : 'We\'ll update your position in real-time. Make sure to arrive when it\'s your turn.'
                      }
                    </p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-4">
                  <Button className="flex-1 bg-blue-600 hover:bg-blue-700">
                    <MapPin className="h-4 w-4 mr-2" />
                    Get Directions
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={handleLeaveQueue}
                    disabled={leavingQueue}
                    className="flex-1"
                  >
                    {leavingQueue ? "Leaving..." : "Leave Queue"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Shop Info */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="text-lg">Barbershop Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm">
                <div className="flex items-center">
                  <MapPin className="h-4 w-4 text-gray-400 mr-3" />
                  <span>{queueEntry.barbershop.address.street}, {queueEntry.barbershop.address.city}</span>
                </div>
                <div className="flex items-center">
                  <Clock className="h-4 w-4 text-gray-400 mr-3" />
                  <span>Open today</span>
                </div>
                <div className="flex items-center">
                  <span className="w-4 h-4 mr-3 text-center text-gray-400">📞</span>
                  <span>{queueEntry.barbershop.contact.phone}</span>
                </div>
                {queueEntry.barbershop.contact.email && (
                  <div className="flex items-center">
                    <span className="w-4 h-4 mr-3 text-center text-gray-400">✉️</span>
                    <span>{queueEntry.barbershop.contact.email}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
