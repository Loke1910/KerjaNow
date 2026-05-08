import { SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";

const locations = ["All Locations", "Kuala Lumpur", "Petaling Jaya", "Shah Alam", "Johor Bahru", "Penang", "Ipoh", "Melaka", "Kota Kinabalu", "Kuching", "Cyberjaya", "Putrajaya"];
const jobTypes = ["All Types", "Full-time", "Part-time", "Internship", "Contract", "Freelance"];
const categories = ["All Categories", "F&B", "Retail", "Office", "Technology", "Healthcare", "Education", "Logistics", "Construction", "Creative", "Customer Service", "Other"];

export default function FilterBar({ filters, onFilterChange }) {
  const [open, setOpen] = useState(false);

  const hasActive = filters.location !== "All Locations" || filters.jobType !== "All Types" || filters.category !== "All Categories" || filters.salaryMin > 0;

  const reset = () => onFilterChange({ location: "All Locations", jobType: "All Types", category: "All Categories", salaryMin: 0 });

  return (
    <div className="flex items-center gap-2">
      {/* Quick filters - desktop */}
      <div className="hidden sm:flex items-center gap-2 flex-1 flex-wrap">
        <Select value={filters.location} onValueChange={v => onFilterChange({ ...filters, location: v })}>
          <SelectTrigger className="w-auto min-w-[140px] rounded-xl h-9 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>{locations.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent>
        </Select>

        <Select value={filters.jobType} onValueChange={v => onFilterChange({ ...filters, jobType: v })}>
          <SelectTrigger className="w-auto min-w-[120px] rounded-xl h-9 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>{jobTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
        </Select>

        <Select value={filters.category} onValueChange={v => onFilterChange({ ...filters, category: v })}>
          <SelectTrigger className="w-auto min-w-[140px] rounded-xl h-9 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>{categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
        </Select>

        {hasActive && (
          <Button variant="ghost" size="sm" onClick={reset} className="h-9 rounded-xl text-xs text-muted-foreground gap-1">
            <X className="w-3 h-3" /> Clear
          </Button>
        )}
      </div>

      {/* Mobile filter sheet */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="outline" size="sm" className="sm:hidden rounded-xl h-9 gap-2 relative">
            <SlidersHorizontal className="w-4 h-4" /> Filters
            {hasActive && <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full gradient-primary" />}
          </Button>
        </SheetTrigger>
        <SheetContent side="bottom" className="rounded-t-3xl pb-safe">
          <SheetHeader className="mb-6">
            <SheetTitle>Filter Jobs</SheetTitle>
          </SheetHeader>
          <div className="space-y-4 pb-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Location</label>
              <Select value={filters.location} onValueChange={v => onFilterChange({ ...filters, location: v })}>
                <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>{locations.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Job Type</label>
              <Select value={filters.jobType} onValueChange={v => onFilterChange({ ...filters, jobType: v })}>
                <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>{jobTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Category</label>
              <Select value={filters.category} onValueChange={v => onFilterChange({ ...filters, category: v })}>
                <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>{categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                Min Salary: RM{filters.salaryMin.toLocaleString()}
              </label>
              <Slider
                value={[filters.salaryMin]}
                onValueChange={([v]) => onFilterChange({ ...filters, salaryMin: v })}
                min={0} max={10000} step={500}
                className="mt-2"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <Button variant="outline" onClick={reset} className="flex-1 rounded-xl">Reset</Button>
              <Button onClick={() => setOpen(false)} className="flex-1 gradient-primary text-white rounded-xl">Apply</Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Desktop salary filter */}
      <div className="hidden sm:flex items-center gap-2">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="sm" className="rounded-xl h-9 gap-2 relative">
              <SlidersHorizontal className="w-4 h-4" /> Salary
              {filters.salaryMin > 0 && <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full gradient-primary" />}
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-72">
            <SheetHeader className="mb-6">
              <SheetTitle>Salary Filter</SheetTitle>
            </SheetHeader>
            <div className="space-y-4">
              <label className="text-xs font-medium text-muted-foreground">
                Min Salary: RM{filters.salaryMin.toLocaleString()}
              </label>
              <Slider
                value={[filters.salaryMin]}
                onValueChange={([v]) => onFilterChange({ ...filters, salaryMin: v })}
                min={0} max={10000} step={500}
              />
              <Button onClick={() => setOpen(false)} className="w-full gradient-primary text-white rounded-xl">Done</Button>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </div>
  );
}