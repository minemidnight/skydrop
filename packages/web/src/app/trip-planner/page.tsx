'use client';

import { useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PaywallGate } from '@/components/paywall/PaywallGate';
import {
  Calendar,
  MapPin,
  Plane,
  Users,
  DollarSign,
  CheckCircle,
  Info,
  Download,
  Save,
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface TripDetails {
  destination: string;
  startDate: string;
  endDate: string;
  travelers: number;
  experience: 'tandem' | 'aff' | 'licensed';
  budget: number;
  accommodationType: 'hostel' | 'hotel' | 'airbnb' | 'onsite';
}

export default function TripPlannerPage() {
  const [step, setStep] = useState(1);
  const [tripDetails, setTripDetails] = useState<TripDetails>({
    destination: '',
    startDate: '',
    endDate: '',
    travelers: 1,
    experience: 'tandem',
    budget: 1000,
    accommodationType: 'hotel',
  });

  const destinations = [
    { value: 'spain', label: 'Spain', dropzones: 32 },
    { value: 'usa-florida', label: 'Florida, USA', dropzones: 28 },
    { value: 'new-zealand', label: 'New Zealand', dropzones: 15 },
    { value: 'dubai', label: 'Dubai, UAE', dropzones: 3 },
    { value: 'australia', label: 'Australia', dropzones: 45 },
    { value: 'switzerland', label: 'Switzerland', dropzones: 12 },
  ];

  const calculateTripCost = () => {
    const days = Math.ceil(
      (new Date(tripDetails.endDate).getTime() -
        new Date(tripDetails.startDate).getTime()) /
        (1000 * 60 * 60 * 24)
    );

    const costs = {
      accommodation: {
        hostel: 30,
        hotel: 80,
        airbnb: 60,
        onsite: 20,
      },
      jumping: {
        tandem: 250,
        aff: 1500,
        licensed: 30,
      },
    };

    const accommodationCost =
      costs.accommodation[tripDetails.accommodationType] *
      days *
      tripDetails.travelers;
    const jumpingCost =
      tripDetails.experience === 'aff'
        ? costs.jumping.aff * tripDetails.travelers
        : tripDetails.experience === 'tandem'
          ? costs.jumping.tandem * tripDetails.travelers
          : costs.jumping.licensed * 10 * tripDetails.travelers; // Assume 10 jumps for licensed

    return {
      accommodation: accommodationCost,
      jumping: jumpingCost,
      food: days * 40 * tripDetails.travelers,
      transport: 200 * tripDetails.travelers,
      total:
        accommodationCost +
        jumpingCost +
        days * 40 * tripDetails.travelers +
        200 * tripDetails.travelers,
    };
  };

  const PlannerContent = () => (
    <div className="space-y-8">
      {/* Progress Steps */}
      <div className="flex items-center justify-between mb-8">
        {[1, 2, 3].map(stepNumber => (
          <div key={stepNumber} className="flex items-center">
            <div
              className={`
              w-10 h-10 rounded-full flex items-center justify-center
              ${step >= stepNumber ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600'}
            `}
            >
              {step > stepNumber ? (
                <CheckCircle className="h-5 w-5" />
              ) : (
                stepNumber
              )}
            </div>
            {stepNumber < 3 && (
              <div
                className={`w-full h-1 mx-2 ${step > stepNumber ? 'bg-blue-600' : 'bg-gray-200'}`}
              />
            )}
          </div>
        ))}
      </div>

      {/* Step 1: Destination & Dates */}
      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Where and When?</CardTitle>
            <CardDescription>
              Choose your destination and travel dates
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="destination">Destination</Label>
              <Select
                value={tripDetails.destination}
                onValueChange={(value: string) =>
                  setTripDetails({ ...tripDetails, destination: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a destination" />
                </SelectTrigger>
                <SelectContent>
                  {destinations.map(dest => (
                    <SelectItem key={dest.value} value={dest.value}>
                      <span className="flex items-center justify-between w-full">
                        {dest.label}
                        <span className="text-xs text-gray-500 ml-2">
                          {dest.dropzones} dropzones
                        </span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="startDate">Start Date</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={tripDetails.startDate}
                  onChange={e =>
                    setTripDetails({
                      ...tripDetails,
                      startDate: e.target.value,
                    })
                  }
                />
              </div>
              <div>
                <Label htmlFor="endDate">End Date</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={tripDetails.endDate}
                  onChange={e =>
                    setTripDetails({ ...tripDetails, endDate: e.target.value })
                  }
                />
              </div>
            </div>

            <Button
              className="w-full"
              onClick={() => setStep(2)}
              disabled={
                !tripDetails.destination ||
                !tripDetails.startDate ||
                !tripDetails.endDate
              }
            >
              Next: Trip Details
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Step 2: Trip Details */}
      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle>Trip Details</CardTitle>
            <CardDescription>
              Tell us about your group and experience level
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="travelers">Number of Travelers</Label>
                <Input
                  id="travelers"
                  type="number"
                  min="1"
                  value={tripDetails.travelers}
                  onChange={e =>
                    setTripDetails({
                      ...tripDetails,
                      travelers: parseInt(e.target.value) || 1,
                    })
                  }
                />
              </div>
              <div>
                <Label htmlFor="experience">Experience Level</Label>
                <Select
                  value={tripDetails.experience}
                  onValueChange={(value: string) =>
                    setTripDetails({ ...tripDetails, experience: value as any })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tandem">First Timer (Tandem)</SelectItem>
                    <SelectItem value="aff">AFF Student</SelectItem>
                    <SelectItem value="licensed">Licensed Jumper</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="budget">Budget per Person ($)</Label>
                <Input
                  id="budget"
                  type="number"
                  min="500"
                  value={tripDetails.budget}
                  onChange={e =>
                    setTripDetails({
                      ...tripDetails,
                      budget: parseInt(e.target.value) || 1000,
                    })
                  }
                />
              </div>
              <div>
                <Label htmlFor="accommodation">Accommodation Type</Label>
                <Select
                  value={tripDetails.accommodationType}
                  onValueChange={(value: string) =>
                    setTripDetails({
                      ...tripDetails,
                      accommodationType: value as any,
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hostel">Hostel</SelectItem>
                    <SelectItem value="hotel">Hotel</SelectItem>
                    <SelectItem value="airbnb">Airbnb</SelectItem>
                    <SelectItem value="onsite">On-site Camping</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setStep(1)}
                className="flex-1"
              >
                Back
              </Button>
              <Button onClick={() => setStep(3)} className="flex-1">
                View Your Plan
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 3: Trip Summary */}
      {step === 3 && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Your Skydiving Trip Plan</CardTitle>
              <CardDescription>
                Based on your preferences, here's your customized itinerary
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Destination Overview */}
              <div className="bg-blue-50 rounded-lg p-4">
                <h3 className="font-semibold mb-2">Destination Overview</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600">Location</p>
                    <p className="font-medium">
                      {
                        destinations.find(
                          d => d.value === tripDetails.destination
                        )?.label
                      }
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600">Duration</p>
                    <p className="font-medium">
                      {Math.ceil(
                        (new Date(tripDetails.endDate).getTime() -
                          new Date(tripDetails.startDate).getTime()) /
                          (1000 * 60 * 60 * 24)
                      )}{' '}
                      days
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600">Travelers</p>
                    <p className="font-medium">
                      {tripDetails.travelers} person(s)
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600">Experience</p>
                    <p className="font-medium capitalize">
                      {tripDetails.experience}
                    </p>
                  </div>
                </div>
              </div>

              {/* Cost Breakdown */}
              <div>
                <h3 className="font-semibold mb-3">Estimated Costs</h3>
                <div className="space-y-2">
                  {(() => {
                    const costs = calculateTripCost();
                    return (
                      <>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Accommodation</span>
                          <span className="font-medium">
                            ${costs.accommodation}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Skydiving</span>
                          <span className="font-medium">${costs.jumping}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Food & Dining</span>
                          <span className="font-medium">${costs.food}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Local Transport</span>
                          <span className="font-medium">
                            ${costs.transport}
                          </span>
                        </div>
                        <div className="border-t pt-2 flex justify-between font-semibold">
                          <span>Total Estimate</span>
                          <span className="text-lg">${costs.total}</span>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>

              {/* Recommended Dropzones */}
              <div>
                <h3 className="font-semibold mb-3">Recommended Dropzones</h3>
                <div className="space-y-2">
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium">Example Dropzone 1</p>
                      <p className="text-sm text-gray-600">
                        Twin Otter, Beach landing available
                      </p>
                    </div>
                    <Button size="sm" variant="outline">
                      View
                    </Button>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium">Example Dropzone 2</p>
                      <p className="text-sm text-gray-600">
                        Large fleet, On-site accommodation
                      </p>
                    </div>
                    <Button size="sm" variant="outline">
                      View
                    </Button>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => setStep(2)}
                  className="flex-1"
                >
                  <Calendar className="h-4 w-4 mr-2" />
                  Edit Plan
                </Button>
                <Button className="flex-1">
                  <Download className="h-4 w-4 mr-2" />
                  Download Itinerary
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Additional Resources */}
          <Card className="bg-amber-50 border-amber-200">
            <CardContent className="pt-6">
              <div className="flex items-start">
                <Info className="h-5 w-5 text-amber-600 mr-2 mt-0.5" />
                <div>
                  <h4 className="font-medium text-amber-900">
                    Want more details?
                  </h4>
                  <p className="text-sm text-amber-800 mt-1">
                    Upgrade to Trip Planner for visa requirements, weather
                    patterns, local tips, and booking assistance.
                  </p>
                  <Button className="mt-3" size="sm" asChild>
                    <a href="/subscribe?plan=planner">Upgrade Now</a>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Skydiving Trip Planner
          </h1>
          <p className="text-xl text-gray-600">
            Plan your perfect skydiving adventure with our interactive tool
          </p>
        </div>

        <PaywallGate feature="trip-planner" showPreview={false}>
          <PlannerContent />
        </PaywallGate>
      </div>
    </div>
  );
}
