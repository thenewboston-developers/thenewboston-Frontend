// One section can point another at a plot before sending the player there: Production asks the world map to open a
// plot's upgrade, and the map asks Production to gather on a plot. The section picks the request up when it opens.
export type PlotPurpose = 'gather' | 'upgrade';

let requested: {plotId: number; purpose: PlotPurpose} | null = null;

export const requestPlot = (plotId: number, purpose: PlotPurpose) => {
  requested = {plotId, purpose};
};

export const requestedPlot = (purpose: PlotPurpose) => (requested?.purpose === purpose ? requested.plotId : null);

export const clearRequestedPlot = () => {
  requested = null;
};
