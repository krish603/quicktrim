import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Scissors,
  MapPin,
  Star,
  Clock,
  Users,
  Search,
  LogOut,
  User,
  Loader2,
  AlertCircle
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { barbershopsAPI, Barbershop } from "@/lib/api";

export default function CustomerDashboard() {
  const [searchTerm, setSearchTerm] = useState("");
  const [barbershops, setBarbershops] = useState<Barbershop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchBarbershops = async () => {
      try {
        setLoading(true);
        const shops = await barbershopsAPI.getAll();
        setBarbershops(shops);
      } catch (error: any) {
        setError(error.message || "Failed to fetch barbershops");
      } finally {
        setLoading(false);
      }
    };

    fetchBarbershops();
  }, []);

  const filteredShops = barbershops.filter(shop =>
    shop.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    shop.address.street.toLowerCase().includes(searchTerm.toLowerCase()) ||
    shop.address.city.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleJoinQueue = (shop: Barbershop) => {
    if (!shop.services || shop.services.length === 0) {
      setError("This barbershop has no services available");
      return;
    }

    // For now, use the first service. In a full app, you'd show a service selection modal
    const firstService = shop.services[0];
    navigate("/customer/queue", {
      state: {
        barbershop: shop,
        service: firstService
      }
    });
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
            <Scissors className="h-8 w-8 text-blue-600" />
            <span className="text-2xl font-bold text-gray-900">BarberQueue</span>
          </Link>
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
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Find Your Perfect Cut</h1>
          <p className="text-gray-600">Discover local barbershops and join their queues</p>
        </div>

        {/* Search */}
        <div className="mb-8">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search barbershops..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 h-12"
            />
          </div>
        </div>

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
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            <span className="ml-2 text-gray-600">Loading barbershops...</span>
          </div>
        )}

        {/* Barbershop Grid */}
        {!loading && (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredShops.map((shop) => (
              <Card key={shop._id} className="hover:shadow-lg transition-shadow duration-200">
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-xl mb-1">{shop.name}</CardTitle>
                      <CardDescription className="flex items-center text-sm">
                        <MapPin className="h-3 w-3 mr-1" />
                        {shop.address.street}, {shop.address.city}
                      </CardDescription>
                    </div>
                    <Badge variant={shop.isActive ? "default" : "secondary"} className="ml-2">
                      {shop.isActive ? "Open" : "Closed"}
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  {/* Shop Stats */}
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center">
                      <Star className="h-4 w-4 text-yellow-400 mr-1" />
                      <span className="font-medium">{shop.rating.average}</span>
                      <span className="text-gray-500 ml-1">({shop.rating.totalReviews})</span>
                    </div>
                    <div className="flex items-center text-gray-600">
                      <MapPin className="h-3 w-3 mr-1" />
                      <span>Nearby</span>
                    </div>
                  </div>

                  {/* Queue Info */}
                  <div className="bg-gray-50 rounded-lg p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center text-sm">
                        <Users className="h-4 w-4 text-blue-600 mr-2" />
                        <span className="font-medium">{shop.currentQueue} in queue</span>
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <Clock className="h-4 w-4 mr-1" />
                        <span>{shop.avgWaitTime > 0 ? `~${shop.avgWaitTime} min wait` : "No wait"}</span>
                      </div>
                    </div>
                  </div>

                  {/* Services Preview */}
                  {shop.services && shop.services.length > 0 && (
                    <div className="text-xs text-gray-600">
                      Services: {shop.services.slice(0, 2).map(s => s.name).join(", ")}
                      {shop.services.length > 2 && ` +${shop.services.length - 2} more`}
                    </div>
                  )}

                  {/* Join Queue Button */}
                  <Button
                    onClick={() => handleJoinQueue(shop)}
                    disabled={!shop.isActive || !shop.services?.length}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300"
                  >
                    {!shop.isActive ? "Closed" : !shop.services?.length ? "No Services" : "Join Queue"}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {!loading && filteredShops.length === 0 && !error && (
          <div className="text-center py-12">
            <div className="text-gray-400 mb-4">
              <Search className="h-12 w-12 mx-auto" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No barbershops found</h3>
            <p className="text-gray-600">Try adjusting your search terms</p>
          </div>
        )}
      </div>
    </div>
  );
}
