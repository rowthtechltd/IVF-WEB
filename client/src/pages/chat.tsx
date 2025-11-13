import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Send, Bot, User } from "lucide-react";
import { Link } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import type { ChatMessage } from "@shared/schema";

interface ChatResponse {
  message: ChatMessage;
  suggestions?: string[];
}

export default function Chat() {
  const [newMessage, setNewMessage] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: messages = [], isLoading } = useQuery<ChatMessage[]>({
    queryKey: ["/api/chat/messages"],
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      const response = await apiRequest("POST", "/api/chat/messages", { content });
      return response.json() as Promise<ChatResponse>;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/chat/messages"] });
      setSuggestions(data.suggestions || []);
      setNewMessage("");
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to send message. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSendMessage = (content: string = newMessage) => {
    if (!content.trim()) return;
    
    sendMessageMutation.mutate(content);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const formatTime = (date: string | Date) => {
    return new Date(date).toLocaleTimeString('en-AU', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const defaultSuggestions = [
    "What should I expect at my next appointment?",
    "How can I manage side effects?",
    "What foods help during stimulation?",
    "When should I call my clinic?"
  ];

  const currentSuggestions = suggestions.length > 0 ? suggestions : defaultSuggestions;

  return (
    <div className="min-h-screen bg-background pb-32">
      {/* Header */}
      <div className="flex items-center justify-between p-6 pt-6 bg-card border-b border-border">
        <div className="flex items-center space-x-3">
          <Link href="/">
            <Button 
              variant="ghost" 
              size="icon"
              className="w-10 h-10 rounded-full bg-background shadow-sm"
              data-testid="button-back"
            >
              <ArrowLeft className="text-foreground" size={20} />
            </Button>
          </Link>
          <div>
            <h1 className="font-semibold" data-testid="title-assistant">Bloom Assistant</h1>
            <p className="text-xs text-muted-foreground" data-testid="subtitle-assistant">AI-powered support</p>
          </div>
        </div>
        <div className="w-2 h-2 bg-muted-foreground rounded-full" data-testid="status-online"></div>
      </div>
      
      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-6 pb-32 space-y-6">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex items-start space-x-3">
            <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
              <Bot className="text-primary-foreground" size={16} />
            </div>
            <div className="flex-1">
              <Card className="rounded-2xl rounded-tl-sm p-4 shadow-sm">
                <p className="text-sm text-card-foreground" data-testid="welcome-message">
                  Hi! I'm here to support you through your IVF journey. How can I help you today?
                </p>
              </Card>
              <p className="text-xs text-muted-foreground mt-1" data-testid="welcome-timestamp">Just now</p>
            </div>
          </div>
        ) : (
          messages.map((message, index) => (
            <div 
              key={message.id || index} 
              className={`flex items-start space-x-3 ${message.role === 'user' ? 'justify-end' : ''}`}
              data-testid={`message-${message.role}-${index}`}
            >
              {message.role === 'assistant' && (
                <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                  <Bot className="text-primary-foreground" size={16} />
                </div>
              )}
              
              <div className={`flex-1 ${message.role === 'user' ? 'max-w-xs ml-12' : ''}`}>
                <Card className={`rounded-2xl p-4 shadow-sm ${
                  message.role === 'user' 
                    ? 'bg-primary text-primary-foreground rounded-tr-sm' 
                    : 'rounded-tl-sm'
                }`}>
                  <p className="text-sm whitespace-pre-wrap" data-testid={`message-content-${index}`}>
                    {message.content}
                  </p>
                </Card>
                <p className={`text-xs text-muted-foreground mt-1 ${
                  message.role === 'user' ? 'text-right' : ''
                }`} data-testid={`message-time-${index}`}>
                  {formatTime(message.createdAt || new Date())}
                </p>
              </div>
              
              {message.role === 'user' && (
                <div className="w-8 h-8 bg-secondary rounded-full flex items-center justify-center flex-shrink-0">
                  <User className="text-secondary-foreground" size={16} />
                </div>
              )}
            </div>
          ))
        )}
        
        {sendMessageMutation.isPending && (
          <div className="flex items-start space-x-3">
            <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
              <Bot className="text-primary-foreground" size={16} />
            </div>
            <div className="flex-1">
              <Card className="rounded-2xl rounded-tl-sm p-4 shadow-sm">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
              </Card>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>
      
      {/* Quick Suggestions */}
      {!sendMessageMutation.isPending && (
        <div className="px-6 mb-6">
          <p className="text-sm font-medium text-foreground mb-3" data-testid="suggestions-title">Quick questions:</p>
          <div className="space-y-2">
            {currentSuggestions.slice(0, 3).map((suggestion, index) => (
              <Button
                key={index}
                variant="outline"
                onClick={() => handleSendMessage(suggestion)}
                className="w-full bg-card border border-border rounded-xl p-3 text-left text-sm text-card-foreground h-auto justify-start"
                data-testid={`suggestion-${index}`}
              >
                {suggestion}
              </Button>
            ))}
          </div>
        </div>
      )}
      
      {/* Message Input */}
      <div className="fixed bottom-20 left-0 right-0 max-w-sm mx-auto p-6 bg-background border-t border-border">
        <div className="flex items-center space-x-3">
          <div className="flex-1 relative">
            <Input
              type="text"
              placeholder="Ask me anything about IVF..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={sendMessageMutation.isPending}
              className="w-full bg-card border border-border rounded-2xl pl-4 pr-12 py-4 text-foreground text-sm"
              data-testid="input-message"
            />
            <Button
              onClick={() => handleSendMessage()}
              disabled={!newMessage.trim() || sendMessageMutation.isPending}
              size="icon"
              className="absolute right-3 top-1/2 transform -translate-y-1/2 w-8 h-8 bg-primary rounded-full"
              data-testid="button-send"
            >
              <Send className="text-primary-foreground" size={16} />
            </Button>
          </div>
        </div>
      </div>

      {/* Non-dismissible Disclaimer */}
      <div className="fixed bottom-0 left-0 right-0 max-w-sm mx-auto bg-amber-50 border-t-2 border-amber-400 px-4 py-3 z-50">
        <p className="text-xs text-amber-900 text-center font-medium" data-testid="chat-disclaimer">
          ⚠️ This is not medical advice. Always consult your doctor.
        </p>
      </div>
    </div>
  );
}
