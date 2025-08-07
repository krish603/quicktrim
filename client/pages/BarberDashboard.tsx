import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Scissors,
  Users,
  Clock,
  CheckCircle,
  LogOut,
  User,
  Bell,
  TrendingUp,
  Loader2,
  AlertCircle
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { queueAPI, barbershopsAPI, QueueEntry, Barbershop } from "@/lib/api";

export default function BarberDashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  
  const [barbershops, setBarbershops] = useState<Barbershop[]>([]);
  const [selectedBarbershop, setSelectedBarbershop] = useState<string>("");
  const [queueData, setQueueData] = useState<{
    currentQueue: QueueEntry[];
    pendingRequests: QueueEntry[];
    completedToday: QueueEntry[];
    stats: {
      currentQueueSize: number;
      pendingRequestsCount: number;
      completedTodayCount: number;
    };
  } | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState<string>("");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    address: {
      street: "",
      city: "",
      state: "",
      zipCode: ""
    },
    contact: {
      phone: "",
      email: ""
    }
  });

  // Load barber's barbershops on mount
  useEffect(() => {
    const fetchBarbershops = async () => {
      try {
        setLoading(true);
        const shops = await barbershopsAPI.getMyShops();
        setBarbershops(shops);
        if (shops.length > 0) {
          setSelectedBarbershop(shops[0]._id);
        }
      } catch (error: any) {
        setError(error.message || "Failed to fetch barbershops");
      } finally {
        setLoading(false);
      }
    };

    fetchBarbershops();
  }, []);

  // Load queue data when barbershop is selected
  useEffect(() => {
    if (!selectedBarbershop) return;

    const fetchQueueData = async () => {
      try {
        const data = await queueAPI.getBarbershopQueue(selectedBarbershop);
        setQueueData(data);
      } catch (error: any) {
        setError(error.message || "Failed to fetch queue data");
      }
    };

    fetchQueueData();
    
    // Refresh queue data every 30 seconds
    const interval = setInterval(fetchQueueData, 30000);
    return () => clearInterval(interval);
  }, [selectedBarbershop]);

  const handleAcceptRequest = async (entryId: string) => {
    try {
      setActionLoading(entryId);
      await queueAPI.acceptRequest(entryId);
      
      // Refresh queue data
      if (selectedBarbershop) {
        const data = await queueAPI.getBarbershopQueue(selectedBarbershop);
        setQueueData(data);
      }
    } catch (error: any) {
      setError(error.message || "Failed to accept request");
    } finally {
      setActionLoading("");
    }
  };

  const handleDeclineRequest = async (entryId: string) => {
    try {
      setActionLoading(entryId);
      await queueAPI.declineRequest(entryId);
      
      // Refresh queue data
      if (selectedBarbershop) {
        const data = await queueAPI.getBarbershopQueue(selectedBarbershop);
        setQueueData(data);
      }
    } catch (error: any) {
      setError(error.message || "Failed to decline request");
    } finally {
      setActionLoading("");
    }
  };

  const handleCompleteCustomer = async (entryId: string) => {
    try {
      setActionLoading(entryId);
      await queueAPI.completeService(entryId);
      
      // Refresh queue data
      if (selectedBarbershop) {
        const data = await queueAPI.getBarbershopQueue(selectedBarbershop);
        setQueueData(data);
      }
    } catch (error: any) {
      setError(error.message || "Failed to complete service");
    } finally {
      setActionLoading("");
    }
  };

  const handleRemoveFromQueue = async (entryId: string) => {
    try {
      setActionLoading(entryId);
      await queueAPI.removeFromQueue(entryId);
      
      // Refresh queue data
      if (selectedBarbershop) {
        const data = await queueAPI.getBarbershopQueue(selectedBarbershop);
        setQueueData(data);
      }
    } catch (error: any) {
      setError(error.message || "Failed to remove from queue");
    } finally {
      setActionLoading("");
    }
  };

  const handleCreateBarbershop = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCreateLoading(true);
      setError("");

      // Add mock coordinates for now
      const barbershopData = {
        ...formData,
        address: {
          ...formData.address,
          coordinates: {
            lat: 40.7128, // Default to NYC coordinates
            lng: -74.0060
          }
        }
      };

      const response = await barbershopsAPI.create(barbershopData);

      // Update barbershops list
      setBarbershops([response.barbershop]);
      setSelectedBarbershop(response.barbershop._id);

      // Reset form and close dialog
      setFormData({
        name: "",
        description: "",
        address: { street: "", city: "", state: "", zipCode: "" },
        contact: { phone: "", email: "" }
      });
      setCreateDialogOpen(false);

    } catch (error: any) {
      setError(error.message || "Failed to create barbershop");
    } finally {
      setCreateLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-2">
            <Scissors className="h-8 w-8 text-green-600" />
            <span className="text-2xl font-bold text-gray-900">BarberQueue</span>
          </Link>
          <div className="flex items-center space-x-4">
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="h-5 w-5" />
              {queueData && queueData.stats.pendingRequestsCount > 0 && (
                <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center bg-red-500 text-white text-xs">
                  {queueData.stats.pendingRequestsCount}
                </Badge>
              )}
            </Button>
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
        {/* Error Alert */}
        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-green-600" />
            <span className="ml-2 text-gray-600">Loading dashboard...</span>
          </div>
        )}

        {/* No Barbershops */}
        {!loading && barbershops.length === 0 && (
          <div className="text-center py-12">
            <Scissors className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Barbershops Found</h3>
            <p className="text-gray-600 mb-4">You don't have any barbershops set up yet.</p>
            <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-green-600 hover:bg-green-700">
                  Create Your First Barbershop
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                  <DialogTitle>Create Your Barbershop</DialogTitle>
                  <DialogDescription>
                    Set up your barbershop profile to start managing your queue and customers.
                  </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleCreateBarbershop} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                      <Label htmlFor="name">Barbershop Name *</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="e.g., Classic Cuts"
                        required
                      />
                    </div>

                    <div className="col-span-2">
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        value={formData.description}
                        onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                        placeholder="Describe your barbershop..."
                        rows={3}
                      />
                    </div>

                    <div className="col-span-2">
                      <Label htmlFor="street">Street Address *</Label>
                      <Input
                        id="street"
                        value={formData.address.street}
                        onChange={(e) => setFormData(prev => ({
                          ...prev,
                          address: { ...prev.address, street: e.target.value }
                        }))}
                        placeholder="123 Main Street"
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="city">City *</Label>
                      <Input
                        id="city"
                        value={formData.address.city}
                        onChange={(e) => setFormData(prev => ({
                          ...prev,
                          address: { ...prev.address, city: e.target.value }
                        }))}
                        placeholder="New York"
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="state">State *</Label>
                      <Input
                        id="state"
                        value={formData.address.state}
                        onChange={(e) => setFormData(prev => ({
                          ...prev,
                          address: { ...prev.address, state: e.target.value }
                        }))}
                        placeholder="NY"
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="zipCode">ZIP Code *</Label>
                      <Input
                        id="zipCode"
                        value={formData.address.zipCode}
                        onChange={(e) => setFormData(prev => ({
                          ...prev,
                          address: { ...prev.address, zipCode: e.target.value }
                        }))}
                        placeholder="10001"
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="phone">Phone Number *</Label>
                      <Input
                        id="phone"
                        value={formData.contact.phone}
                        onChange={(e) => setFormData(prev => ({
                          ...prev,
                          contact: { ...prev.contact, phone: e.target.value }
                        }))}
                        placeholder="(555) 123-4567"
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        value={formData.contact.email}
                        onChange={(e) => setFormData(prev => ({
                          ...prev,
                          contact: { ...prev.contact, email: e.target.value }
                        }))}
                        placeholder="info@yourshop.com"
                      />
                    </div>
                  </div>

                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setCreateDialogOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={createLoading}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      {createLoading ? "Creating..." : "Create Barbershop"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        )}

        {/* Dashboard Content */}
        {!loading && barbershops.length > 0 && (
          <>
            {/* Barbershop Selector */}
            <div className="mb-6 flex items-center justify-between">
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {barbershops.length > 1 ? 'Select Barbershop:' : 'Your Barbershop:'}
                </label>
                {barbershops.length > 1 ? (
                  <select
                    value={selectedBarbershop}
                    onChange={(e) => setSelectedBarbershop(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-md bg-white"
                  >
                    {barbershops.map((shop) => (
                      <option key={shop._id} value={shop._id}>
                        {shop.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="text-gray-900 font-medium">{barbershops[0]?.name}</p>
                )}
              </div>
              <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="ml-4">
                    + Add Barbershop
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[600px]">
                  <DialogHeader>
                    <DialogTitle>Create New Barbershop</DialogTitle>
                    <DialogDescription>
                      Add another barbershop to your account.
                    </DialogDescription>
                  </DialogHeader>

                  <form onSubmit={handleCreateBarbershop} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="col-span-2">
                        <Label htmlFor="name">Barbershop Name *</Label>
                        <Input
                          id="name"
                          value={formData.name}
                          onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                          placeholder="e.g., Classic Cuts"
                          required
                        />
                      </div>

                      <div className="col-span-2">
                        <Label htmlFor="description">Description</Label>
                        <Textarea
                          id="description"
                          value={formData.description}
                          onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                          placeholder="Describe your barbershop..."
                          rows={3}
                        />
                      </div>

                      <div className="col-span-2">
                        <Label htmlFor="street">Street Address *</Label>
                        <Input
                          id="street"
                          value={formData.address.street}
                          onChange={(e) => setFormData(prev => ({
                            ...prev,
                            address: { ...prev.address, street: e.target.value }
                          }))}
                          placeholder="123 Main Street"
                          required
                        />
                      </div>

                      <div>
                        <Label htmlFor="city">City *</Label>
                        <Input
                          id="city"
                          value={formData.address.city}
                          onChange={(e) => setFormData(prev => ({
                            ...prev,
                            address: { ...prev.address, city: e.target.value }
                          }))}
                          placeholder="New York"
                          required
                        />
                      </div>

                      <div>
                        <Label htmlFor="state">State *</Label>
                        <Input
                          id="state"
                          value={formData.address.state}
                          onChange={(e) => setFormData(prev => ({
                            ...prev,
                            address: { ...prev.address, state: e.target.value }
                          }))}
                          placeholder="NY"
                          required
                        />
                      </div>

                      <div>
                        <Label htmlFor="zipCode">ZIP Code *</Label>
                        <Input
                          id="zipCode"
                          value={formData.address.zipCode}
                          onChange={(e) => setFormData(prev => ({
                            ...prev,
                            address: { ...prev.address, zipCode: e.target.value }
                          }))}
                          placeholder="10001"
                          required
                        />
                      </div>

                      <div>
                        <Label htmlFor="phone">Phone Number *</Label>
                        <Input
                          id="phone"
                          value={formData.contact.phone}
                          onChange={(e) => setFormData(prev => ({
                            ...prev,
                            contact: { ...prev.contact, phone: e.target.value }
                          }))}
                          placeholder="(555) 123-4567"
                          required
                        />
                      </div>

                      <div>
                        <Label htmlFor="email">Email</Label>
                        <Input
                          id="email"
                          type="email"
                          value={formData.contact.email}
                          onChange={(e) => setFormData(prev => ({
                            ...prev,
                            contact: { ...prev.contact, email: e.target.value }
                          }))}
                          placeholder="info@yourshop.com"
                        />
                      </div>
                    </div>

                    <DialogFooter>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setCreateDialogOpen(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={createLoading}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        {createLoading ? "Creating..." : "Create Barbershop"}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            {/* Dashboard Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center">
                    <Users className="h-8 w-8 text-blue-600" />
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Current Queue</p>
                      <p className="text-2xl font-bold text-gray-900">{queueData?.stats.currentQueueSize || 0}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center">
                    <Clock className="h-8 w-8 text-orange-600" />
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Pending Requests</p>
                      <p className="text-2xl font-bold text-gray-900">{queueData?.stats.pendingRequestsCount || 0}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center">
                    <CheckCircle className="h-8 w-8 text-green-600" />
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Completed Today</p>
                      <p className="text-2xl font-bold text-gray-900">{queueData?.stats.completedTodayCount || 0}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center">
                    <TrendingUp className="h-8 w-8 text-purple-600" />
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Avg Wait Time</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {queueData?.currentQueue.length ? Math.round(queueData.currentQueue.length * 25) : 0}m
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Queue Management Tabs */}
            {queueData && (
              <Tabs defaultValue="current-queue" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="current-queue" className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    Current Queue ({queueData.stats.currentQueueSize})
                  </TabsTrigger>
                  <TabsTrigger value="pending-requests" className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Pending Requests ({queueData.stats.pendingRequestsCount})
                  </TabsTrigger>
                  <TabsTrigger value="completed" className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4" />
                    Completed Today ({queueData.stats.completedTodayCount})
                  </TabsTrigger>
                </TabsList>

                {/* Current Queue Tab */}
                <TabsContent value="current-queue" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Current Queue</CardTitle>
                      <CardDescription>
                        Customers who have been accepted and are waiting for service
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {queueData.currentQueue.length === 0 ? (
                        <div className="text-center py-8">
                          <Users className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                          <h3 className="text-lg font-medium text-gray-900 mb-2">No customers in queue</h3>
                          <p className="text-gray-600">Customers will appear here when you accept their requests</p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {queueData.currentQueue.map((entry) => (
                            <div key={entry._id} className="flex items-center justify-between p-4 border rounded-lg">
                              <div className="flex items-center space-x-4">
                                <Badge variant="outline" className="bg-blue-50 text-blue-700">
                                  #{entry.position}
                                </Badge>
                                <Avatar>
                                  <AvatarFallback>C{entry.position}</AvatarFallback>
                                </Avatar>
                                <div>
                                  <h4 className="font-semibold text-gray-900">Customer #{entry.position}</h4>
                                  <p className="text-sm text-gray-600">{entry.service.name}</p>
                                  <p className="text-xs text-gray-500">Joined at {new Date(entry.joinedAt).toLocaleTimeString()}</p>
                                </div>
                              </div>
                              <div className="flex items-center space-x-3">
                                <div className="text-right">
                                  <p className="text-sm font-medium text-gray-900">{entry.service.duration} min</p>
                                  <p className="text-xs text-gray-500">Est. time</p>
                                </div>
                                <div className="flex space-x-2">
                                  <Button
                                    size="sm"
                                    onClick={() => handleCompleteCustomer(entry._id)}
                                    disabled={actionLoading === entry._id}
                                    className="bg-green-600 hover:bg-green-700"
                                  >
                                    {actionLoading === entry._id ? "Completing..." : "Complete"}
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleRemoveFromQueue(entry._id)}
                                    disabled={actionLoading === entry._id}
                                  >
                                    {actionLoading === entry._id ? "Removing..." : "Remove"}
                                  </Button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Pending Requests Tab */}
                <TabsContent value="pending-requests" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Pending Requests</CardTitle>
                      <CardDescription>
                        Customer requests waiting for your approval
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {queueData.pendingRequests.length === 0 ? (
                        <div className="text-center py-8">
                          <Clock className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                          <h3 className="text-lg font-medium text-gray-900 mb-2">No pending requests</h3>
                          <p className="text-gray-600">New customer requests will appear here</p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {queueData.pendingRequests.map((request) => (
                            <div key={request._id} className="flex items-center justify-between p-4 border rounded-lg bg-orange-50">
                              <div className="flex items-center space-x-4">
                                <Badge className="bg-orange-100 text-orange-700">
                                  NEW
                                </Badge>
                                <Avatar>
                                  <AvatarFallback>C</AvatarFallback>
                                </Avatar>
                                <div>
                                  <h4 className="font-semibold text-gray-900">New Customer</h4>
                                  <p className="text-sm text-gray-600">{request.service.name}</p>
                                  <p className="text-xs text-gray-500">Requested at {new Date(request.joinedAt).toLocaleTimeString()}</p>
                                </div>
                              </div>
                              <div className="flex items-center space-x-3">
                                <div className="text-right">
                                  <p className="text-sm font-medium text-gray-900">{request.service.duration} min</p>
                                  <p className="text-xs text-gray-500">Est. time</p>
                                </div>
                                <div className="flex space-x-2">
                                  <Button
                                    size="sm"
                                    onClick={() => handleAcceptRequest(request._id)}
                                    disabled={actionLoading === request._id}
                                    className="bg-green-600 hover:bg-green-700"
                                  >
                                    {actionLoading === request._id ? "Accepting..." : "Accept"}
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    onClick={() => handleDeclineRequest(request._id)}
                                    disabled={actionLoading === request._id}
                                  >
                                    {actionLoading === request._id ? "Declining..." : "Decline"}
                                  </Button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Completed Tab */}
                <TabsContent value="completed" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Completed Today</CardTitle>
                      <CardDescription>
                        Customers you've served today
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {queueData.completedToday.length === 0 ? (
                        <div className="text-center py-8">
                          <CheckCircle className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                          <h3 className="text-lg font-medium text-gray-900 mb-2">No completed services</h3>
                          <p className="text-gray-600">Completed customers will appear here</p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {queueData.completedToday.map((customer) => (
                            <div key={customer._id} className="flex items-center justify-between p-4 border rounded-lg bg-green-50">
                              <div className="flex items-center space-x-4">
                                <Badge className="bg-green-100 text-green-700">
                                  <CheckCircle className="h-3 w-3 mr-1" />
                                  DONE
                                </Badge>
                                <Avatar>
                                  <AvatarFallback>C</AvatarFallback>
                                </Avatar>
                                <div>
                                  <h4 className="font-semibold text-gray-900">Customer Service</h4>
                                  <p className="text-sm text-gray-600">{customer.service.name}</p>
                                  <p className="text-xs text-gray-500">Completed at {customer.completedAt ? new Date(customer.completedAt).toLocaleTimeString() : 'N/A'}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <Badge variant="outline" className="text-green-600">
                                  Completed
                                </Badge>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            )}
          </>
        )}
      </div>
    </div>
  );
}
