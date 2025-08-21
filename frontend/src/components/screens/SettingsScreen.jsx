
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Key, Database, Brain, Clock, CheckCircle, AlertCircle } from "lucide-react";
import { useState } from "react";

export function SettingsScreen() {
  const [continuousLearning, setContinuousLearning] = useState(true);
  const [retrainFrequency, setRetrainFrequency] = useState("weekly");
  const [apiKeys, setApiKeys] = useState({
    openai: "REDACTED***************",
    clinical: "ck-***************",
    market: ""
  });

  const dataSources = [
    { name: "EHR System", status: "connected", lastSync: "2 hours ago" },
    { name: "Clinical Trials DB", status: "connected", lastSync: "1 hour ago" },
    { name: "Market Data Feed", status: "error", lastSync: "6 hours ago" },
    { name: "Lab Results API", status: "connected", lastSync: "30 minutes ago" }
  ];

  return (
    <div className="p-6 space-y-6 bg-slate-50 min-h-screen">
      <div>
        <h1 className="screen-heading text-slate-900 text-3xl md:text-4xl">Settings & Integration</h1>
        <p className="text-slate-600 mt-1">Configure API keys, data sources, and AI model parameters</p>
      </div>

      {/* API Key Management */}
      <Card className="bg-white border-slate-200">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-slate-900 flex items-center">
            <Key className="w-5 h-5 mr-2 text-blue-600" />
            API Key Management
          </CardTitle>
          <p className="text-sm text-slate-600">Manage external service authentication</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="openai-key" className="text-sm font-medium text-slate-700">
                OpenAI API Key
              </Label>
              <div className="flex space-x-2 mt-1">
                <Input
                  id="openai-key"
                  type="password"
                  value={apiKeys.openai}
                  onChange={(e) => setApiKeys({...apiKeys, openai: e.target.value})}
                  placeholder="REDACTED..."
                />
                <Button variant="outline">Test</Button>
              </div>
            </div>
            
            <div>
              <Label htmlFor="clinical-key" className="text-sm font-medium text-slate-700">
                Clinical Data API
              </Label>
              <div className="flex space-x-2 mt-1">
                <Input
                  id="clinical-key"
                  type="password"
                  value={apiKeys.clinical}
                  onChange={(e) => setApiKeys({...apiKeys, clinical: e.target.value})}
                  placeholder="ck-..."
                />
                <Button variant="outline">Test</Button>
              </div>
            </div>
            
            <div>
              <Label htmlFor="market-key" className="text-sm font-medium text-slate-700">
                Market Data API
              </Label>
              <div className="flex space-x-2 mt-1">
                <Input
                  id="market-key"
                  type="password"
                  value={apiKeys.market}
                  onChange={(e) => setApiKeys({...apiKeys, market: e.target.value})}
                  placeholder="mk-..."
                />
                <Button variant="outline" disabled={!apiKeys.market}>Test</Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Data Source Integration */}
      <Card className="bg-white border-slate-200">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-slate-900 flex items-center">
            <Database className="w-5 h-5 mr-2 text-green-600" />
            CRM/Data Source Integration
          </CardTitle>
          <p className="text-sm text-slate-600">Monitor and configure data pipeline connections</p>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {dataSources.map((source, index) => (
              <div key={index} className="flex items-center justify-between p-3 border border-slate-200 rounded-lg">
                <div className="flex items-center space-x-3">
                  {source.status === "connected" ? (
                    <CheckCircle className="w-5 h-5 text-green-500" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-red-500" />
                  )}
                  <div>
                    <p className="font-medium text-slate-900">{source.name}</p>
                    <p className="text-sm text-slate-500">Last sync: {source.lastSync}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge 
                    variant={source.status === "connected" ? "secondary" : "destructive"}
                    className={source.status === "connected" 
                      ? "bg-green-100 text-green-800" 
                      : "bg-red-100 text-red-800"
                    }
                  >
                    {source.status === "connected" ? "Online" : "Error"}
                  </Badge>
                  <Switch 
                    checked={source.status === "connected"}
                    disabled={source.status === "error"}
                  />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* AI Model Configuration */}
      <Card className="bg-white border-slate-200">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-slate-900 flex items-center">
            <Brain className="w-5 h-5 mr-2 text-purple-600" />
            AI Model Configuration
          </CardTitle>
          <p className="text-sm text-slate-600">Configure learning and retraining parameters</p>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="continuous-learning" className="text-sm font-medium text-slate-700">
                Enable Continuous Learning
              </Label>
              <p className="text-xs text-slate-500 mt-1">
                Allow models to adapt based on new data and outcomes
              </p>
            </div>
            <Switch
              id="continuous-learning"
              checked={continuousLearning}
              onCheckedChange={setContinuousLearning}
            />
          </div>

          <Separator />

          <div>
            <Label htmlFor="retrain-frequency" className="text-sm font-medium text-slate-700">
              Model Retrain Frequency
            </Label>
            <Select value={retrainFrequency} onValueChange={setRetrainFrequency}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="weekly">Weekly</SelectItem>
                <SelectItem value="monthly">Monthly</SelectItem>
                <SelectItem value="quarterly">Quarterly</SelectItem>
                <SelectItem value="custom">Custom Cron</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-slate-500 mt-1">
              More frequent retraining improves accuracy but increases compute costs
            </p>
          </div>

          <Separator />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <Clock className="w-6 h-6 text-blue-600 mx-auto mb-2" />
              <div className="text-sm font-medium text-blue-900">Next Retrain</div>
              <div className="text-xs text-blue-700">3 days, 14 hours</div>
            </div>
            
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <Brain className="w-6 h-6 text-green-600 mx-auto mb-2" />
              <div className="text-sm font-medium text-green-900">Active Models</div>
              <div className="text-xs text-green-700">7 running</div>
            </div>
            
            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <CheckCircle className="w-6 h-6 text-purple-600 mx-auto mb-2" />
              <div className="text-sm font-medium text-purple-900">Model Health</div>
              <div className="text-xs text-purple-700">All systems optimal</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Save Settings */}
      <div className="flex justify-end space-x-2">
        <Button variant="outline">Reset to Defaults</Button>
        <Button className="bg-blue-600 hover:bg-blue-700">
          Save Configuration
        </Button>
      </div>
    </div>
  );
}
