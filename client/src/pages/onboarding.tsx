import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/lib/supabase";
import { useLocation } from "wouter";

export default function Onboarding() {
  const [step, setStep] = useState(1);
  const [treatmentType, setTreatmentType] = useState("ivf");
  const [age, setAge] = useState("");
  const [location, setLocation] = useState("");
  const [clinicName, setClinicName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  
  const { toast } = useToast();
  const [, setLocationPath] = useLocation();

  const handleContinue = () => {
    if (step === 1 && treatmentType) {
      setStep(2);
    } else if (step === 2 && age && location) {
      setStep(3);
    }
  };

  const handleComplete = async () => {
    setIsLoading(true);
    
    try {
      const { data: { user }, error } = await supabase.auth.updateUser({
        data: {
          treatment_type: treatmentType,
          age: parseInt(age),
          location,
          clinic_name: clinicName || null,
          onboarding_completed: true,
        },
      });

      if (error) throw error;

      toast({
        title: "Profile complete!",
        description: "Welcome to Bloom. Let's get started!",
      });
      
      setLocationPath("/");
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to complete onboarding. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const treatmentOptions = [
    { value: "ivf", label: "IVF", description: "In Vitro Fertilization" },
    { value: "iui", label: "IUI", description: "Intrauterine Insemination" },
    { value: "fet", label: "Frozen embryo transfer", description: "Frozen Embryo Transfer" },
    { value: "egg-freezing", label: "Egg freezing", description: "Fertility Preservation" },
  ];

  const ages = Array.from({ length: 25 }, (_, i) => i + 20);
  const locations = [
    "Sydney, NSW",
    "Melbourne, VIC",
    "Brisbane, QLD",
    "Perth, WA",
    "Adelaide, SA",
    "Canberra, ACT",
    "Darwin, NT",
    "Hobart, TAS",
  ];

  return (
    <div className="max-w-sm mx-auto min-h-screen bg-background">
      {/* Header */}
      <div className="flex items-center justify-between p-6 pt-12">
        <Button
          variant="ghost"
          size="icon"
          onClick={handleBack}
          className="w-10 h-10 rounded-full bg-card shadow-sm"
          data-testid="button-back"
        >
          <ArrowLeft className="text-foreground" size={20} />
        </Button>
        <h1 className="font-semibold" data-testid="title-profile-setup">Profile Setup</h1>
        <div className="w-10"></div>
      </div>
      
      {/* Progress */}
      <div className="px-6 mb-8">
        <div className="flex justify-between text-xs text-muted-foreground mb-2">
          <span data-testid="text-step">Step {step} of 3</span>
          <span data-testid="text-progress">{Math.round((step / 3) * 100)}%</span>
        </div>
        <div className="w-full bg-muted rounded-full h-2">
          <div 
            className="bg-primary h-2 rounded-full transition-all duration-300" 
            style={{ width: `${(step / 3) * 100}%` }}
          ></div>
        </div>
      </div>
      
      {/* Step Content */}
      <div className="px-6 space-y-3">
        {step === 1 && (
          <div>
            <Label className="block text-sm font-medium text-foreground mb-3" data-testid="label-treatment-type">
              What type of treatment are you undergoing?
            </Label>
            <RadioGroup value={treatmentType} onValueChange={setTreatmentType} className="space-y-3">
              {treatmentOptions.map((option) => (
                <Card 
                  key={option.value}
                  className={`rounded-2xl p-4 border-2 shadow-sm cursor-pointer transition-colors ${
                    treatmentType === option.value ? 'border-primary' : 'border-border'
                  }`}
                >
                  <div className="flex items-center">
                    <RadioGroupItem value={option.value} id={option.value} className="text-primary" />
                    <Label htmlFor={option.value} className="ml-3 flex-1 cursor-pointer">
                      <div className="font-medium text-card-foreground" data-testid={`option-${option.value}-label`}>
                        {option.label}
                      </div>
                      <div className="text-sm text-muted-foreground" data-testid={`option-${option.value}-description`}>
                        {option.description}
                      </div>
                    </Label>
                  </div>
                </Card>
              ))}
            </RadioGroup>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="block text-sm font-medium text-foreground mb-2" data-testid="label-age">
                  Age
                </Label>
                <Select value={age} onValueChange={setAge}>
                  <SelectTrigger className="w-full bg-input border border-border rounded-xl p-3" data-testid="select-age">
                    <SelectValue placeholder="Select age" />
                  </SelectTrigger>
                  <SelectContent>
                    {ages.map(ageOption => (
                      <SelectItem key={ageOption} value={ageOption.toString()}>
                        {ageOption}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="block text-sm font-medium text-foreground mb-2" data-testid="label-location">
                  Location
                </Label>
                <Select value={location} onValueChange={setLocation}>
                  <SelectTrigger className="w-full bg-input border border-border rounded-xl p-3" data-testid="select-location">
                    <SelectValue placeholder="Select location" />
                  </SelectTrigger>
                  <SelectContent>
                    {locations.map(loc => (
                      <SelectItem key={loc} value={loc}>
                        {loc}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <Label className="block text-sm font-medium text-foreground mb-3" data-testid="label-clinic">
              Current Clinic (Optional)
            </Label>
            <Select value={clinicName} onValueChange={setClinicName}>
              <SelectTrigger className="w-full bg-input border border-border rounded-xl p-3" data-testid="select-clinic">
                <SelectValue placeholder="Select your clinic" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sydney-ivf">Sydney IVF</SelectItem>
                <SelectItem value="monash-ivf">Monash IVF</SelectItem>
                <SelectItem value="city-fertility">City Fertility Centre</SelectItem>
                <SelectItem value="fertility-first">Fertility First</SelectItem>
                <SelectItem value="genea">Genea</SelectItem>
                <SelectItem value="virtus-health">Virtus Health</SelectItem>
                <SelectItem value="adora-fertility">Adora Fertility</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground mt-2" data-testid="text-clinic-help">
              This helps us provide more personalized insights and connect you with relevant resources.
            </p>
          </div>
        )}
      </div>
      
      {/* Continue Button */}
      <div className="fixed bottom-0 left-0 right-0 max-w-sm mx-auto p-6 bg-background">
        <Button 
          onClick={step === 3 ? handleComplete : handleContinue}
          disabled={
            (step === 1 && !treatmentType) ||
            (step === 2 && (!age || !location)) ||
            isLoading
          }
          className="w-full bg-primary text-primary-foreground py-4 rounded-2xl font-semibold shadow-sm h-auto"
          data-testid="button-continue"
        >
          {isLoading ? "Completing..." : step === 3 ? "Complete Setup" : "Continue"}
        </Button>
      </div>
    </div>
  );
}
