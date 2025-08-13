'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  Save,
  Globe,
  Phone,
  Mail,
  MapPin,
  Clock,
  Plane,
  Users,
  DollarSign,
  Info,
} from 'lucide-react';
import { toast } from 'sonner';

interface DropzoneData {
  name: string;
  description: string;
  website: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  region: string;
  country: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  operatingHours: {
    monday: string;
    tuesday: string;
    wednesday: string;
    thursday: string;
    friday: string;
    saturday: string;
    sunday: string;
  };
  aircraft: string[];
  facilities: string[];
  services: string[];
  pricing: {
    tandem: number;
    aff: number;
    licensed: number;
  };
  isYearRound: boolean;
  hasAccommodation: boolean;
  hasRestaurant: boolean;
  hasEquipmentRental: boolean;
}

export default function ListingManagementPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [dropzoneData, setDropzoneData] = useState<DropzoneData>({
    name: 'Skydive Example',
    description:
      'Premier skydiving center offering tandem jumps and AFF training.',
    website: 'https://example-dropzone.com',
    phone: '+1 (555) 123-4567',
    email: 'info@example-dropzone.com',
    address: '123 Airport Road',
    city: 'Example City',
    region: 'State',
    country: 'USA',
    coordinates: { lat: 40.7128, lng: -74.006 },
    operatingHours: {
      monday: '9:00 AM - 5:00 PM',
      tuesday: '9:00 AM - 5:00 PM',
      wednesday: '9:00 AM - 5:00 PM',
      thursday: '9:00 AM - 5:00 PM',
      friday: '9:00 AM - 6:00 PM',
      saturday: '8:00 AM - 7:00 PM',
      sunday: '8:00 AM - 7:00 PM',
    },
    aircraft: ['Cessna Caravan', 'Twin Otter'],
    facilities: ['Packing area', 'Classroom', 'Lounge', 'Camping'],
    services: ['Tandem', 'AFF', 'Video/Photo', 'Equipment rental'],
    pricing: {
      tandem: 299,
      aff: 1500,
      licensed: 27,
    },
    isYearRound: true,
    hasAccommodation: true,
    hasRestaurant: false,
    hasEquipmentRental: true,
  });

  const handleSave = async () => {
    setLoading(true);
    try {
      // TODO: Implement API call to save dropzone data
      await new Promise(resolve => setTimeout(resolve, 1000));
      toast.success('Listing updated successfully!');
    } catch (error) {
      toast.error('Failed to update listing');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Manage Listing</h1>
          <p className="text-gray-600">
            Update your dropzone information to keep jumpers informed
          </p>
        </div>
        <Button onClick={handleSave} disabled={loading}>
          <Save className="h-4 w-4 mr-2" />
          {loading ? 'Saving...' : 'Save Changes'}
        </Button>
      </div>

      {/* Basic Information */}
      <Card>
        <CardHeader>
          <CardTitle>Basic Information</CardTitle>
          <CardDescription>
            Essential details about your dropzone
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="name">Dropzone Name</Label>
              <Input
                id="name"
                value={dropzoneData.name}
                onChange={e =>
                  setDropzoneData({ ...dropzoneData, name: e.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="website">Website</Label>
              <div className="flex">
                <Globe className="h-4 w-4 mr-2 mt-3 text-gray-400" />
                <Input
                  id="website"
                  type="url"
                  value={dropzoneData.website}
                  onChange={e =>
                    setDropzoneData({
                      ...dropzoneData,
                      website: e.target.value,
                    })
                  }
                />
              </div>
            </div>
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              rows={4}
              value={dropzoneData.description}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                setDropzoneData({
                  ...dropzoneData,
                  description: e.target.value,
                })
              }
              placeholder="Tell jumpers what makes your dropzone special..."
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="phone">Phone</Label>
              <div className="flex">
                <Phone className="h-4 w-4 mr-2 mt-3 text-gray-400" />
                <Input
                  id="phone"
                  type="tel"
                  value={dropzoneData.phone}
                  onChange={e =>
                    setDropzoneData({ ...dropzoneData, phone: e.target.value })
                  }
                />
              </div>
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <div className="flex">
                <Mail className="h-4 w-4 mr-2 mt-3 text-gray-400" />
                <Input
                  id="email"
                  type="email"
                  value={dropzoneData.email}
                  onChange={e =>
                    setDropzoneData({ ...dropzoneData, email: e.target.value })
                  }
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Location */}
      <Card>
        <CardHeader>
          <CardTitle>Location</CardTitle>
          <CardDescription>Help jumpers find your dropzone</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="address">Street Address</Label>
            <div className="flex">
              <MapPin className="h-4 w-4 mr-2 mt-3 text-gray-400" />
              <Input
                id="address"
                value={dropzoneData.address}
                onChange={e =>
                  setDropzoneData({ ...dropzoneData, address: e.target.value })
                }
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <Label htmlFor="city">City</Label>
              <Input
                id="city"
                value={dropzoneData.city}
                onChange={e =>
                  setDropzoneData({ ...dropzoneData, city: e.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="region">State/Region</Label>
              <Input
                id="region"
                value={dropzoneData.region}
                onChange={e =>
                  setDropzoneData({ ...dropzoneData, region: e.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="country">Country</Label>
              <Input
                id="country"
                value={dropzoneData.country}
                onChange={e =>
                  setDropzoneData({ ...dropzoneData, country: e.target.value })
                }
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Operating Hours */}
      <Card>
        <CardHeader>
          <CardTitle>Operating Hours</CardTitle>
          <CardDescription>
            When jumpers can visit your dropzone
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {Object.entries(dropzoneData.operatingHours).map(([day, hours]) => (
              <div key={day} className="flex items-center justify-between">
                <Label className="capitalize w-24">{day}</Label>
                <Input
                  className="max-w-xs"
                  value={hours}
                  onChange={e =>
                    setDropzoneData({
                      ...dropzoneData,
                      operatingHours: {
                        ...dropzoneData.operatingHours,
                        [day]: e.target.value,
                      },
                    })
                  }
                  placeholder="9:00 AM - 5:00 PM"
                />
              </div>
            ))}
          </div>

          <div className="flex items-center space-x-2 mt-4">
            <Switch
              id="year-round"
              checked={dropzoneData.isYearRound}
              onCheckedChange={(checked: boolean) =>
                setDropzoneData({ ...dropzoneData, isYearRound: checked })
              }
            />
            <Label htmlFor="year-round">Open year-round</Label>
          </div>
        </CardContent>
      </Card>

      {/* Pricing */}
      <Card id="pricing">
        <CardHeader>
          <CardTitle>Pricing</CardTitle>
          <CardDescription>
            Keep your pricing information up to date
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <Label htmlFor="tandem-price">Tandem Jump</Label>
              <div className="flex">
                <DollarSign className="h-4 w-4 mr-2 mt-3 text-gray-400" />
                <Input
                  id="tandem-price"
                  type="number"
                  value={dropzoneData.pricing.tandem}
                  onChange={e =>
                    setDropzoneData({
                      ...dropzoneData,
                      pricing: {
                        ...dropzoneData.pricing,
                        tandem: parseInt(e.target.value) || 0,
                      },
                    })
                  }
                />
              </div>
            </div>
            <div>
              <Label htmlFor="aff-price">AFF Course</Label>
              <div className="flex">
                <DollarSign className="h-4 w-4 mr-2 mt-3 text-gray-400" />
                <Input
                  id="aff-price"
                  type="number"
                  value={dropzoneData.pricing.aff}
                  onChange={e =>
                    setDropzoneData({
                      ...dropzoneData,
                      pricing: {
                        ...dropzoneData.pricing,
                        aff: parseInt(e.target.value) || 0,
                      },
                    })
                  }
                />
              </div>
            </div>
            <div>
              <Label htmlFor="licensed-price">Licensed Jump</Label>
              <div className="flex">
                <DollarSign className="h-4 w-4 mr-2 mt-3 text-gray-400" />
                <Input
                  id="licensed-price"
                  type="number"
                  value={dropzoneData.pricing.licensed}
                  onChange={e =>
                    setDropzoneData({
                      ...dropzoneData,
                      pricing: {
                        ...dropzoneData.pricing,
                        licensed: parseInt(e.target.value) || 0,
                      },
                    })
                  }
                />
              </div>
            </div>
          </div>

          <div className="mt-4 p-4 bg-blue-50 rounded-lg">
            <div className="flex items-start">
              <Info className="h-5 w-5 text-blue-600 mr-2 mt-0.5" />
              <div className="text-sm text-blue-800">
                <p className="font-medium">Premium Feature</p>
                <p>
                  Upgrade to Featured or Premium to display pricing on your
                  listing.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Aircraft & Facilities */}
      <Card>
        <CardHeader>
          <CardTitle>Aircraft & Facilities</CardTitle>
          <CardDescription>
            Equipment and amenities at your dropzone
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <Label>Aircraft</Label>
            <div className="flex flex-wrap gap-2 mt-2">
              {dropzoneData.aircraft.map((aircraft, index) => (
                <Badge key={index} variant="secondary">
                  <Plane className="h-3 w-3 mr-1" />
                  {aircraft}
                </Badge>
              ))}
              <Button variant="outline" size="sm">
                Add Aircraft
              </Button>
            </div>
          </div>

          <div>
            <Label>Facilities</Label>
            <div className="grid grid-cols-2 gap-4 mt-2">
              <div className="flex items-center space-x-2">
                <Switch
                  id="accommodation"
                  checked={dropzoneData.hasAccommodation}
                  onCheckedChange={(checked: boolean) =>
                    setDropzoneData({
                      ...dropzoneData,
                      hasAccommodation: checked,
                    })
                  }
                />
                <Label htmlFor="accommodation">On-site accommodation</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="restaurant"
                  checked={dropzoneData.hasRestaurant}
                  onCheckedChange={(checked: boolean) =>
                    setDropzoneData({ ...dropzoneData, hasRestaurant: checked })
                  }
                />
                <Label htmlFor="restaurant">Restaurant/Cafe</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="equipment"
                  checked={dropzoneData.hasEquipmentRental}
                  onCheckedChange={(checked: boolean) =>
                    setDropzoneData({
                      ...dropzoneData,
                      hasEquipmentRental: checked,
                    })
                  }
                />
                <Label htmlFor="equipment">Equipment rental</Label>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
