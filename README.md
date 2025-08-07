# Multi-TL Ranking Resolver

Turn multiple Team-Lead (TL) ranked lists with overlaps into **one conflict-free, auditable ranking** with near-zero Unit-Lead (UL) work.

## 🎯 Purpose

This application solves the problem of merging multiple team-lead rankings into a single, conflict-free ranking while maintaining full auditability and transparency of the decision-making process.

## 🚀 Features

### Screen 1: Team-Lead Ranked Lists
- **Import Data**: Upload CSV or paste text with format `TL-ID,Employee-ID,Rank`
- **Visual Cluster Table**: See all TL rankings with duplicate employees highlighted
- **Statistics**: View TL count, unique employees, and duplicate count
- **Sample Data**: Load example data to test the application

### Screen 2: Dedup Review (Optional)
- **Review Decisions**: See how duplicates were resolved
- **Override Capability**: UL can override automatic decisions if needed
- **Cluster Preview**: View the unique clusters before merging

### Screen 3: Merge Progress
- **Live Merge Tree**: Visual representation of the merging process
- **Working Area**: Shows current comparison and decision reasons
- **Node Inspector**: Click any node to view audit details
- **Real-time Logs**: Track the merge progress

### Screen 4: Final Ranking & Audit
- **Final Ranking**: Complete ordered list with employee chips
- **Download Options**: Export as CSV or JSON audit log
- **Audit Trail**: Full transparency of all decisions made
- **Statistics**: Summary of decision types and counts

## 🏗️ Architecture

### Data Structures
```typescript
type Employee = { id: string; name: string };
type RankEntry = { employeeId: string; rank: number };
type Ballot = { tlId: string; entries: RankEntry[] };
type Cluster = { id: string; ownerTl?: string; employeeIds: string[] };
type AuditRow = {
  compared: [string, string];
  winner: string;
  reason: "majority" | "tie-flip" | "transitive" | "copeland" | "best-rank" | "no-evidence-flip";
  voteBreakdown?: [number, number];
};
```

### Algorithm Overview

1. **Best-Fit Deduplication**: For each employee appearing in multiple TLs, keep them in the TL where they have the best rank
2. **Vote Table Building**: Create pairwise comparison counts between all employees
3. **Cycle Resolution**: Break cycles in the wins graph to create acyclic ordering
4. **Cluster Merging**: Use pointer-based merging with pairwise decision cascade

## 🛠️ Technology Stack

- **Frontend**: React 18 with TypeScript
- **Styling**: Tailwind CSS with custom components
- **Icons**: Lucide React
- **Build Tool**: Vite
- **Routing**: React Router DOM

## 📦 Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open http://localhost:3000 in your browser

## 🎨 UI/UX Features

- **Modern Design**: Clean, professional interface with consistent styling
- **Responsive Layout**: Works on desktop and mobile devices
- **Visual Feedback**: Color-coded status indicators and progress tracking
- **Accessibility**: Proper ARIA labels and keyboard navigation
- **Interactive Elements**: Hover states, loading indicators, and smooth transitions

## 🔄 Workflow

1. **Import Data**: Upload or paste TL rankings
2. **Review Clusters**: See how duplicates are resolved
3. **Merge Process**: Watch the algorithm build the final ranking
4. **Download Results**: Export the final ranking and audit trail

## 🎯 Next Steps

The current implementation provides the complete UI framework. The next phase will implement:

1. **Core Algorithms**: Best-fit deduplication, vote table building, cycle resolution
2. **State Management**: Proper data flow between screens
3. **Real Processing**: Replace mock data with actual calculations
4. **Error Handling**: Robust error handling and validation
5. **Performance Optimization**: Handle large datasets efficiently

## 📝 License

This project is licensed under the MIT License. 

## How to Run the app
```
npm : File C:\Program Files\nodejs\npm.ps1 cannot be loaded because running scripts is disabled on this system.
```

Here are several ways to fix this:

## 🔧 **Solution 1: Use the .cmd version (Recommended)**

```bash
& "C:\Program Files\nodejs\npm.cmd" run dev
```
## 🔧 **Solution 2: Change PowerShell Execution Policy**

If you want to fix this permanently, run PowerShell as Administrator and execute:

```bash
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```
## 🔧 **Solution 3: Use the PATH method we've been using**

The method we've been using should work:

```bash
$env:PATH += ";C:\Program Files\nodejs"; & "C:\Program Files\nodejs\npm.cmd" run dev
```
## 🎯 **Quick Fix - Use this command:**

```powershell
& "C:\Program Files\nodejs\npm.cmd" run dev
```

This bypasses the PowerShell execution policy by using the `.cmd` version of npm directly.

## 📝 **Alternative Solutions:**

### **Option A: Use Command Prompt instead of PowerShell**
1. Open Command Prompt (cmd)
2. Navigate to your project: `cd C:\Projects\Merge.Multi_TL.Duplication`
3. Run: `npm run dev`

### **Option B: Fix PowerShell Execution Policy (Permanent)**
1. Open PowerShell as Administrator
2. Run: `Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser`
3. Type `Y` to confirm
4. Now `npm run dev` will work normally

### **Option C: Use the full path method**
```powershell
$env:PATH += ";C:\Program Files\nodejs"; & "C:\Program Files\nodejs\npm.cmd" run dev
```

## 🚀 **Current Status:**

The app should now be running! Check your browser at:
- `http://localhost:3000` (if port 3000 is available)
- `http://localhost:3001` (if Vite switched to 3001)

The server is likely running on **port 3001** based on the terminal output showing "Port 3000 is in use, trying another one..."

**Try opening:** `http://localhost:3001` in your browser! 🎯