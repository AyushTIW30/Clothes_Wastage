import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Calculator as CalculatorIcon, Edit, ChartBar, Save, Download, Plus, Redo } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { calculationInputSchema, type CalculationInput, type CalculationResults, type SaveCalculation } from "@shared/schema";

interface CombinationWithKey extends SaveCalculation {
  key: string;
}

export default function Calculator() {
  const [results, setResults] = useState<CalculationResults | null>(null);
  const [selectedCombination, setSelectedCombination] = useState<string>("");
  const [formData, setFormData] = useState<CalculationInput | null>(null);
  const { toast } = useToast();

  const form = useForm<CalculationInput>({
    resolver: zodResolver(calculationInputSchema),
    defaultValues: {
      clothName: "",
      clothColor: "",
      totalMaterial: 0,
      doorLength: 0,
      windowLength: 0,
    },
  });

  const calculateMutation = useMutation({
    mutationFn: async (data: CalculationInput): Promise<CalculationResults> => {
      const response = await apiRequest("POST", "/api/calculate", data);
      return response.json();
    },
    onSuccess: (data, variables) => {
      setResults(data);
      setFormData(variables);
      setSelectedCombination("combo"); // Default to combo selection
      toast({
        title: "Success",
        description: "Calculations completed successfully!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to calculate combinations",
        variant: "destructive",
      });
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: SaveCalculation) => {
      const response = await apiRequest("POST", "/api/calculations", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Calculation saved successfully!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save calculation",
        variant: "destructive",
      });
    },
  });

  const downloadMutation = useMutation({
    mutationFn: async (data: SaveCalculation) => {
      const response = await apiRequest("POST", "/api/download-excel", data);
      const blob = await response.blob();
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `material-calculation-${Date.now()}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Excel file download started!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to download Excel file",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: CalculationInput) => {
    calculateMutation.mutate(data);
  };

  const handleReset = () => {
    form.reset();
    setResults(null);
    setSelectedCombination("");
    setFormData(null);
    toast({
      title: "Form Reset",
      description: "Form has been reset",
    });
  };

  const calculateEfficiency = (wastage: number, total: number): number => {
    return Math.round(((total - wastage) / total) * 10000) / 100;
  };

  const getSelectedCombinationData = (): CombinationWithKey | null => {
    if (!results || !selectedCombination || !formData) return null;
    
    const combination = results[selectedCombination as keyof CalculationResults];
    const efficiency = calculateEfficiency(combination.wastage, formData.totalMaterial);
    
    return {
      key: selectedCombination,
      clothName: formData.clothName,
      clothColor: formData.clothColor,
      totalMaterial: formData.totalMaterial,
      doorLength: formData.doorLength,
      windowLength: formData.windowLength,
      selectedCombination: selectedCombination as "only_doors" | "only_windows" | "combo",
      doors: combination.doors,
      windows: combination.windows,
      wastage: combination.wastage,
      efficiency,
    };
  };

  const handleSave = () => {
    const data = getSelectedCombinationData();
    if (data) {
      saveMutation.mutate(data);
    }
  };

  const handleDownload = () => {
    const data = getSelectedCombinationData();
    if (data) {
      downloadMutation.mutate(data);
    }
  };

  const handleNewCalculation = () => {
    form.reset();
    setResults(null);
    setSelectedCombination("");
    setFormData(null);
    toast({
      title: "Ready",
      description: "Ready for new calculation",
    });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border shadow-sm">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="bg-primary text-primary-foreground p-2 rounded-lg">
              <CalculatorIcon className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Material Combination Calculator</h1>
              <p className="text-muted-foreground text-sm">Calculate optimal door and window combinations from your material</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-6 py-8">
        {/* Input Form */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Edit className="h-5 w-5 text-primary" />
              Material Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="clothName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Cloth Name</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Enter cloth type or name" 
                            {...field} 
                            data-testid="input-cloth-name"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="clothColor"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Cloth Color</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Enter cloth color" 
                            {...field} 
                            data-testid="input-cloth-color"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="totalMaterial"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Total Material Length</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input
                              type="number"
                              placeholder="100"
                              step="0.01"
                              min="0.01"
                              {...field}
                              onChange={e => field.onChange(parseFloat(e.target.value) || 0)}
                              data-testid="input-total-material"
                            />
                            <span className="absolute right-3 top-2 text-muted-foreground text-sm">meters</span>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="doorLength"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Door Length Requirement</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input
                              type="number"
                              placeholder="2.5"
                              step="0.01"
                              min="0.01"
                              {...field}
                              onChange={e => field.onChange(parseFloat(e.target.value) || 0)}
                              data-testid="input-door-length"
                            />
                            <span className="absolute right-3 top-2 text-muted-foreground text-sm">meters</span>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="windowLength"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Window Length Requirement</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input
                              type="number"
                              placeholder="1.5"
                              step="0.01"
                              min="0.01"
                              {...field}
                              onChange={e => field.onChange(parseFloat(e.target.value) || 0)}
                              data-testid="input-window-length"
                            />
                            <span className="absolute right-3 top-2 text-muted-foreground text-sm">meters</span>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <div className="flex gap-3 pt-4">
                  <Button 
                    type="submit" 
                    disabled={calculateMutation.isPending}
                    data-testid="button-calculate"
                    className="flex items-center gap-2"
                  >
                    <CalculatorIcon className="h-4 w-4" />
                    {calculateMutation.isPending ? "Calculating..." : "Calculate Combinations"}
                  </Button>
                  
                  <Button 
                    type="button" 
                    variant="secondary"
                    onClick={handleReset}
                    data-testid="button-reset"
                    className="flex items-center gap-2"
                  >
                    <Redo className="h-4 w-4" />
                    Reset
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* Loading State */}
        {calculateMutation.isPending && (
          <Card className="mb-8">
            <CardContent className="py-8">
              <div className="flex items-center justify-center gap-3">
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-primary border-t-transparent" />
                <span className="text-foreground">Calculating combinations...</span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Results Section */}
        {results && formData && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ChartBar className="h-5 w-5 text-primary" />
                Calculation Results
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* Material Info */}
              <div className="bg-muted/50 rounded-lg p-4 mb-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Cloth Name:</span>
                    <span className="font-medium text-foreground ml-2" data-testid="text-result-cloth-name">
                      {formData.clothName}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Cloth Color:</span>
                    <span className="font-medium text-foreground ml-2" data-testid="text-result-cloth-color">
                      {formData.clothColor}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Total Material:</span>
                    <span className="font-medium text-foreground ml-2" data-testid="text-result-total-material">
                      {formData.totalMaterial}m
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Door Length:</span>
                    <span className="font-medium text-foreground ml-2" data-testid="text-result-door-length">
                      {formData.doorLength}m
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Window Length:</span>
                    <span className="font-medium text-foreground ml-2" data-testid="text-result-window-length">
                      {formData.windowLength}m
                    </span>
                  </div>
                </div>
              </div>
              
              {/* Results Table */}
              <div className="overflow-x-auto">
                <RadioGroup value={selectedCombination} onValueChange={setSelectedCombination}>
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Select</th>
                        <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Combination Type</th>
                        <th className="text-center py-3 px-2 text-sm font-medium text-muted-foreground">Doors</th>
                        <th className="text-center py-3 px-2 text-sm font-medium text-muted-foreground">Windows</th>
                        <th className="text-center py-3 px-2 text-sm font-medium text-muted-foreground">Material Wastage</th>
                        <th className="text-center py-3 px-2 text-sm font-medium text-muted-foreground">Efficiency</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(results).map(([key, result]) => {
                        const efficiency = calculateEfficiency(result.wastage, formData.totalMaterial);
                        const isRecommended = key === 'combo';
                        
                        return (
                          <tr key={key} className="border-b border-border hover:bg-muted/30 transition-colors">
                            <td className="py-4 px-2">
                              <RadioGroupItem 
                                value={key} 
                                id={key}
                                data-testid={`radio-combination-${key}`}
                              />
                            </td>
                            <td className="py-4 px-2">
                              <Label htmlFor={key} className="flex items-center gap-2 cursor-pointer">
                                <span className="font-medium text-foreground">{result.type}</span>
                                {isRecommended && (
                                  <span className="bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full font-medium">
                                    Recommended
                                  </span>
                                )}
                              </Label>
                            </td>
                            <td className="py-4 px-2 text-center">
                              <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-sm font-medium ${
                                result.doors > 0 ? 'bg-blue-50 text-blue-700' : 'bg-gray-100 text-gray-600'
                              }`}>
                                <span data-testid={`text-doors-${key}`}>{result.doors}</span>
                              </span>
                            </td>
                            <td className="py-4 px-2 text-center">
                              <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-sm font-medium ${
                                result.windows > 0 ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'
                              }`}>
                                <span data-testid={`text-windows-${key}`}>{result.windows}</span>
                              </span>
                            </td>
                            <td className="py-4 px-2 text-center">
                              <span className="text-orange-600 font-medium" data-testid={`text-wastage-${key}`}>
                                {result.wastage}m
                              </span>
                            </td>
                            <td className="py-4 px-2 text-center">
                              <span className="text-green-600 font-medium" data-testid={`text-efficiency-${key}`}>
                                {efficiency}%
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </RadioGroup>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Action Buttons */}
        {results && (
          <div className="flex flex-col sm:flex-row gap-3">
            <Button 
              onClick={handleSave}
              disabled={!selectedCombination || saveMutation.isPending}
              className="flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700"
              data-testid="button-save-calculation"
            >
              <Save className="h-4 w-4" />
              {saveMutation.isPending ? "Saving..." : "Save Calculation"}
            </Button>
            
            <Button 
              onClick={handleDownload}
              disabled={!selectedCombination || downloadMutation.isPending}
              className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700"
              data-testid="button-download-excel"
            >
              <Download className="h-4 w-4" />
              {downloadMutation.isPending ? "Downloading..." : "Download Excel"}
            </Button>
            
            <Button 
              variant="secondary"
              onClick={handleNewCalculation}
              className="flex items-center justify-center gap-2"
              data-testid="button-new-calculation"
            >
              <Plus className="h-4 w-4" />
              New Calculation
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}
