# Cloth Calculation Application

## Overview

This is a full-stack web application that calculates optimal fabric cutting combinations for doors and windows. The application helps users determine the most efficient way to cut fabric with minimal waste by calculating different combinations of door and window lengths from available material.

The system consists of a React frontend with shadcn/ui components, an Express.js backend with calculation logic, and PostgreSQL database integration for storing calculations and user data.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript and Vite for development
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design tokens and CSS variables
- **State Management**: React Hook Form for form handling, TanStack Query for server state
- **Routing**: Wouter for client-side routing
- **Build Tool**: Vite with custom configuration for development and production builds

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **API Design**: RESTful endpoints for calculations and data persistence
- **Request Handling**: JSON body parsing and URL encoding support
- **Error Handling**: Centralized error middleware with status code management
- **Logging**: Custom request/response logging for API endpoints

### Data Storage Solutions
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Schema Management**: Drizzle Kit for migrations and schema synchronization
- **Connection**: Neon Database serverless PostgreSQL adapter
- **Fallback Storage**: In-memory storage implementation for development/testing

### Database Schema
- **Users Table**: Basic user authentication with username/password
- **Calculations Table**: Stores fabric calculation results including cloth name, cloth color, material amounts, dimensions, selected combinations, and efficiency metrics
- **Primary Keys**: UUID generation with PostgreSQL's gen_random_uuid()
- **Timestamps**: Automatic creation timestamp tracking

### API Endpoints
- **POST /api/calculate**: Accepts fabric dimensions and returns optimal cutting combinations
- **POST /api/save**: Persists calculation results to database
- **GET /api/export**: Exports calculation data (likely as Excel/XLSX format based on dependencies)

### Calculation Logic
- **Combination Types**: Only doors, only windows, and mixed combinations
- **Optimization**: Minimizes fabric waste by testing different door/window ratios
- **Efficiency Calculation**: Tracks material usage efficiency percentages
- **Result Format**: Returns doors count, windows count, and wastage for each combination type

### Authentication and Authorization
- **Session Management**: Express sessions with PostgreSQL session store (connect-pg-simple)
- **User Management**: Basic username/password authentication system
- **Session Storage**: Database-backed session persistence

## External Dependencies

### Database Services
- **Neon Database**: Serverless PostgreSQL hosting platform
- **Connection**: Uses DATABASE_URL environment variable for connection string

### Development Tools
- **Replit Integration**: Custom Vite plugins for Replit development environment
- **Error Handling**: Runtime error overlay for development debugging
- **Code Mapping**: Cartographer plugin for enhanced development experience

### UI Framework Dependencies
- **Radix UI**: Comprehensive set of unstyled, accessible UI primitives
- **Lucide React**: Icon library for consistent iconography
- **Class Variance Authority**: Utility for creating variant-based component APIs
- **Tailwind Merge**: Intelligent Tailwind class merging utility

### Form and Data Handling
- **React Hook Form**: Performant form library with minimal re-renders
- **Zod**: TypeScript-first schema validation library
- **TanStack Query**: Powerful data synchronization for React applications
- **Date-fns**: Modern date utility library

### File Processing
- **XLSX**: Excel file reading and writing capabilities for data export functionality

### Build and Development
- **ESBuild**: Fast JavaScript bundler for production builds
- **TSX**: TypeScript execution engine for development server
- **PostCSS**: CSS processing with Autoprefixer for vendor prefixes