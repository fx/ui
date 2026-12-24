// A consumer cannot install Recharts itself, so the charts module re-exports what a chart is made of.
export {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  XAxis,
  YAxis,
} from 'recharts'
export * from '../../src/components/ui/chart'
