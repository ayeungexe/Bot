import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { PlayCircle, StopCircle } from 'lucide-react';
import { createWebSocket } from '@/lib/websocket';
import type { SurveyRun } from '@shared/schema';

export default function Dashboard() {
  const [ws, setWs] = useState<WebSocket | null>(null);
  const [currentRun, setCurrentRun] = useState<SurveyRun | null>(null);
  const [email, setEmail] = useState('alan.myeung@gmail.com');
  const [password, setPassword] = useState('Zero11223344!!@@');
  const [targetSurveys, setTargetSurveys] = useState(10);

  const { data: surveyRuns, refetch } = useQuery<SurveyRun[]>({
    queryKey: ['/api/survey-runs'],
  });

  useEffect(() => {
    const socket = createWebSocket((data) => {
      console.log('WebSocket message:', data);
      
      if (data.type === 'run_created' || data.type === 'progress' || data.type === 'run_completed' || data.type === 'run_failed') {
        setCurrentRun(data.run);
        refetch();
      }
    });
    
    setWs(socket);
    
    return () => {
      socket.close();
    };
  }, [refetch]);

  const startBot = () => {
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      console.error('WebSocket not connected');
      return;
    }
    
    ws.send(JSON.stringify({
      type: 'start_bot',
      config: {
        email,
        password,
        targetSurveys,
      },
    }));
  };

  const progress = currentRun 
    ? (currentRun.surveysCompleted / targetSurveys) * 100 
    : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
            Survey Junkie Bot Dashboard
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Automated survey completion with real-time monitoring
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <Card data-testid="card-bot-control">
            <CardHeader>
              <CardTitle>Bot Control</CardTitle>
              <CardDescription>Configure and start the survey bot</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="input-email">Email</Label>
                <Input
                  id="input-email"
                  data-testid="input-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                />
              </div>
              <div>
                <Label htmlFor="input-password">Password</Label>
                <Input
                  id="input-password"
                  data-testid="input-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Your password"
                />
              </div>
              <div>
                <Label htmlFor="input-target">Target Surveys</Label>
                <Input
                  id="input-target"
                  data-testid="input-target"
                  type="number"
                  value={targetSurveys}
                  onChange={(e) => setTargetSurveys(parseInt(e.target.value) || 10)}
                  min={1}
                  max={50}
                />
              </div>
              <Button
                data-testid="button-start-bot"
                onClick={startBot}
                disabled={currentRun?.status === 'running'}
                className="w-full"
              >
                {currentRun?.status === 'running' ? (
                  <>
                    <StopCircle className="mr-2 h-4 w-4" />
                    Bot Running...
                  </>
                ) : (
                  <>
                    <PlayCircle className="mr-2 h-4 w-4" />
                    Start Bot
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          <Card data-testid="card-current-status">
            <CardHeader>
              <CardTitle>Current Status</CardTitle>
              <CardDescription>Live bot activity monitoring</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {currentRun ? (
                <>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">Status</span>
                      <span 
                        data-testid="text-status"
                        className={`font-semibold ${
                          currentRun.status === 'running' 
                            ? 'text-blue-600 dark:text-blue-400' 
                            : currentRun.status === 'completed'
                            ? 'text-green-600 dark:text-green-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {currentRun.status.toUpperCase()}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">Surveys Completed</span>
                      <span data-testid="text-surveys-completed" className="font-semibold text-gray-900 dark:text-white">
                        {currentRun.surveysCompleted} / {targetSurveys}
                      </span>
                    </div>
                    <Progress value={progress} className="h-2" data-testid="progress-surveys" />
                  </div>
                  
                  <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <p data-testid="text-current-step" className="text-sm text-blue-900 dark:text-blue-100">
                      {currentRun.currentStep}
                    </p>
                  </div>

                  {currentRun.error && (
                    <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                      <p data-testid="text-error" className="text-sm text-red-900 dark:text-red-100">
                        Error: {currentRun.error}
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  <p>No bot running. Click "Start Bot" to begin.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card data-testid="card-recent-runs">
          <CardHeader>
            <CardTitle>Recent Runs</CardTitle>
            <CardDescription>History of survey bot executions</CardDescription>
          </CardHeader>
          <CardContent>
            {surveyRuns && surveyRuns.length > 0 ? (
              <div className="space-y-2">
                {surveyRuns.slice(-5).reverse().map((run) => (
                  <div
                    key={run.id}
                    data-testid={`run-${run.id}`}
                    className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-lg"
                  >
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">
                        Run {run.id}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {new Date(run.startedAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900 dark:text-white">
                        {run.surveysCompleted} surveys
                      </p>
                      <p className={`text-sm ${
                        run.status === 'completed' 
                          ? 'text-green-600 dark:text-green-400' 
                          : run.status === 'running'
                          ? 'text-blue-600 dark:text-blue-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}>
                        {run.status}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                <p>No runs yet. Start the bot to see history.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
