import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ArrowLeft } from "lucide-react";
import { useLocation } from "wouter";

export default function FAQs() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setLocation("/")}
            data-testid="button-back"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-2xl font-bold">Frequently Asked Questions</h1>
        </div>

        <div className="space-y-3">
          <Card>
            <CardHeader>
              <CardTitle>General Questions</CardTitle>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible>
                <AccordionItem value="q1">
                  <AccordionTrigger>What is Bloom?</AccordionTrigger>
                  <AccordionContent>
                    Bloom is a comprehensive fertility tracking application designed specifically for women going
                    through IVF and fertility treatments in Australia. It helps you track cycles, medications,
                    symptoms, appointments, and provides community support and AI-powered assistance throughout
                    your fertility journey.
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="q2">
                  <AccordionTrigger>Is my data secure?</AccordionTrigger>
                  <AccordionContent>
                    Yes, your data is securely stored and encrypted. We use industry-standard security measures
                    to protect your personal health information. Your data is never shared with third parties
                    without your explicit consent. For more details, please review our Privacy Policy.
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="q3">
                  <AccordionTrigger>Can I use Bloom for free?</AccordionTrigger>
                  <AccordionContent>
                    Yes, Bloom offers a free tier with core tracking features. Premium features may be available
                    in the future for additional functionality. Check the app for current pricing and feature
                    availability.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Tracking Features</CardTitle>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible>
                <AccordionItem value="q4">
                  <AccordionTrigger>What types of cycles can I track?</AccordionTrigger>
                  <AccordionContent>
                    Bloom supports tracking for IVF (In Vitro Fertilization), IUI (Intrauterine Insemination),
                    FET (Frozen Embryo Transfer), and Egg Freezing cycles. You can track multiple cycles and
                    view your complete treatment history.
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="q5">
                  <AccordionTrigger>How do medication reminders work?</AccordionTrigger>
                  <AccordionContent>
                    When you add a medication and enable reminders, Bloom will send you notifications at the
                    specified times to remind you to take your medication. You can customize reminder times
                    and frequency based on your medication schedule.
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="q6">
                  <AccordionTrigger>Can I export my data?</AccordionTrigger>
                  <AccordionContent>
                    Data export features are coming soon. This will allow you to download your tracking data
                    in various formats to share with your healthcare provider or for your own records.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>AI Assistant</CardTitle>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible>
                <AccordionItem value="q7">
                  <AccordionTrigger>What can the AI assistant help with?</AccordionTrigger>
                  <AccordionContent>
                    The AI assistant can provide information about fertility treatments, answer general questions
                    about the IVF process, offer emotional support, and help you understand your tracking data.
                    However, it should not be used as a substitute for professional medical advice.
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="q8">
                  <AccordionTrigger>Is the AI assistant a replacement for my doctor?</AccordionTrigger>
                  <AccordionContent>
                    No, the AI assistant is for informational and support purposes only. It should never replace
                    consultation with your healthcare provider. Always consult your doctor or fertility specialist
                    for medical advice, diagnosis, or treatment recommendations.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Community</CardTitle>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible>
                <AccordionItem value="q9">
                  <AccordionTrigger>How does the community feature work?</AccordionTrigger>
                  <AccordionContent>
                    The community feature allows you to connect with other women going through similar fertility
                    journeys. You can share experiences, ask questions, and offer support. You have the option
                    to post anonymously if you prefer to keep your identity private.
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="q10">
                  <AccordionTrigger>Can I post anonymously?</AccordionTrigger>
                  <AccordionContent>
                    Yes, when creating a post or comment in the community, you can choose to post anonymously.
                    This allows you to share your experiences and seek support while maintaining your privacy.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Still Have Questions?</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-4">
                If you didn't find the answer you're looking for, please contact our support team:
              </p>
              <Button
                variant="default"
                className="w-full"
                onClick={() => window.open("mailto:support@bloom.com")}
                data-testid="button-contact-support"
              >
                Contact Support
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
