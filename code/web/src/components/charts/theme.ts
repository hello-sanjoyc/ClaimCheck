import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";

Chart.register(ArcElement, BarElement, CategoryScale, Legend, LinearScale, LineElement, PointElement, Tooltip);
Chart.defaults.color = "#53626e";
Chart.defaults.font.family = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';

/**
 * Chart series colours, in fixed order. Brand teal and amber are stepped slightly so they pass
 * colour-vision, chroma and 3:1 contrast checks as data marks. Charts always carry text labels too.
 */
export const SERIES = ["#008c84", "#c9820f", "#2a78d6", "#d55181", "#4a3aa7", "#e34948", "#008300"] as const;

export const GRID = "#e8e6df";
