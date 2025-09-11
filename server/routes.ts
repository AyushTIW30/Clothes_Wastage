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
  app.post("/api/download-excel", async (req, res) => {
    try {
      const saveData = saveCalculationSchema.parse(req.body);
      
      // Create Excel workbook
      const workbook = XLSX.utils.book_new();
      
      // Create worksheet data
      const worksheetData = [
        ['Material Calculation Report'],
        [''],
        ['Cloth Name:', saveData.clothName],
        ['Cloth Color:', saveData.clothColor],
        ['Total Material:', `${saveData.totalMaterial}m`],
        ['Door Length Requirement:', `${saveData.doorLength}m`],
        ['Window Length Requirement:', `${saveData.windowLength}m`],
        [''],
        ['Selected Combination:', saveData.selectedCombination.replace('_', ' ').toUpperCase()],
        [''],
        ['Results:'],
        ['Doors:', saveData.doors],
        ['Windows:', saveData.windows],
        ['Material Wastage:', `${saveData.wastage}m`],
        ['Efficiency:', `${saveData.efficiency}%`],
        [''],
        ['Generated on:', new Date().toLocaleString()],
      ];
      
      const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
      
      // Set column widths
      worksheet['!cols'] = [
        { wch: 25 },
        { wch: 20 }
      ];
      
      // Add worksheet to workbook
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Calculation Results');
      
      // Generate Excel buffer
      const excelBuffer = XLSX.write(workbook, { 
        type: 'buffer', 
        bookType: 'xlsx' 
      });
      
      // Set headers for file download
      const fileName = `material-calculation-${Date.now()}.xlsx`;
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      
      res.send(excelBuffer);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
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
