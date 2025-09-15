import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  calculationInputSchema, 
  saveCalculationSchema,
  type CalculationResults,
  type SaveCalculation 
} from "@shared/schema";
import * as XLSX from 'xlsx';

function calculateCombinations(total: number, door: number, window: number): CalculationResults {
  const combinations: CalculationResults = {} as CalculationResults;

  // Only Doors
  const doorsOnly = Math.floor(total / door);
  const wastageDoors = total - (doorsOnly * door);
  combinations.only_doors = {
    type: 'Only Doors',
    doors: doorsOnly,
    windows: 0,
    wastage: Math.round(wastageDoors * 100) / 100
  };

  // Only Windows
  const windowsOnly = Math.floor(total / window);
  const wastageWindows = total - (windowsOnly * window);
  combinations.only_windows = {
    type: 'Only Windows',
    doors: 0,
    windows: windowsOnly,
    wastage: Math.round(wastageWindows * 100) / 100
  };

  // Combo (more doors than windows)
  const maxDoors = Math.floor(total / door);
  let bestCombo = { doors: 0, windows: 0, wastage: total };

  for (let d = maxDoors; d >= 0; d--) {
    const remaining = total - (d * door);
    const w = Math.floor(remaining / window);
    const wastage = remaining - (w * window);

    if (d >= w && wastage < bestCombo.wastage) {
      bestCombo = {
        doors: d,
        windows: w,
        wastage: Math.round(wastage * 100) / 100
      };
    }
  }

  combinations.combo = {
    type: 'Combo',
    doors: bestCombo.doors,
    windows: bestCombo.windows,
    wastage: bestCombo.wastage
  };

  return combinations;
}

function calculateEfficiency(wastage: number, total: number): number {
  return Math.round(((total - wastage) / total) * 10000) / 100;
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Calculate combinations endpoint
  app.post("/api/calculate", async (req, res) => {
    try {
      const input = calculationInputSchema.parse(req.body);
      
      const results = calculateCombinations(
        input.totalMaterial,
        input.doorLength,
        input.windowLength
      );

      res.json(results);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Save calculation endpoint
  app.post("/api/calculations", async (req, res) => {
    try {
      const saveData = saveCalculationSchema.parse(req.body);
      
      const calculation = await storage.createCalculation({
        clothName: saveData.clothName,
        clothColor: saveData.clothColor,
        totalMaterial: saveData.totalMaterial,
        doorLength: saveData.doorLength,
        windowLength: saveData.windowLength,
        selectedCombination: saveData.selectedCombination,
        doors: saveData.doors,
        windows: saveData.windows,
        wastage: saveData.wastage,
        efficiency: saveData.efficiency,
      });

      res.json(calculation);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Download Excel endpoint
  app.get("/api/download-excel", async (req, res) => {
    try {
      // Get all saved calculations
      const calculations = await storage.getAllCalculations();
      
      // Create Excel workbook
      const workbook = XLSX.utils.book_new();
      
      // Create table headers
      const headers = [
        'Date',
        'Cloth Name',
        'Cloth Color', 
        'Total Material (m)',
        'Door Length (m)',
        'Window Length (m)',
        'Selected Combination',
        'Doors',
        'Windows',
        'Wastage (m)',
        'Efficiency (%)'
      ];
      
      // Create worksheet data starting with headers
      const worksheetData: any[][] = [headers];
      
      // Add each calculation as a row
      calculations.forEach(calc => {
        // Safely handle date formatting
        const date = new Date(calc.createdAt as any);
        const dateStr = isNaN(+date) ? '' : date.toLocaleDateString();
        
        worksheetData.push([
          dateStr,
          calc.clothName,
          calc.clothColor,
          calc.totalMaterial,
          calc.doorLength,
          calc.windowLength,
          calc.selectedCombination.replace('_', ' ').toUpperCase(),
          calc.doors,
          calc.windows,
          calc.wastage,
          calc.efficiency
        ]);
      });
      
      // If no calculations, add a message
      if (calculations.length === 0) {
        worksheetData.push(['No calculations found']);
      }
      
      const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
      
      // Set column widths
      worksheet['!cols'] = [
        { wch: 12 }, // Date
        { wch: 15 }, // Cloth Name
        { wch: 12 }, // Cloth Color
        { wch: 15 }, // Total Material
        { wch: 12 }, // Door Length
        { wch: 15 }, // Window Length
        { wch: 18 }, // Selected Combination
        { wch: 8 },  // Doors
        { wch: 8 },  // Windows
        { wch: 12 }, // Wastage
        { wch: 12 }  // Efficiency
      ];
      
      // Add worksheet to workbook
      XLSX.utils.book_append_sheet(workbook, worksheet, 'All Calculations');
      
      // Generate Excel buffer
      const excelBuffer = XLSX.write(workbook, { 
        type: 'buffer', 
        bookType: 'xlsx' 
      });
      
      // Set headers for file download
      const fileName = `all-calculations-${Date.now()}.xlsx`;
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      
      res.send(excelBuffer);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get all calculations
  app.get("/api/calculations", async (req, res) => {
    try {
      const calculations = await storage.getAllCalculations();
      res.json(calculations);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
