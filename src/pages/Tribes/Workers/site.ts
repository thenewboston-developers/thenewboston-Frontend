// Which building form is open in Production: the one of a facility, or the upgrade of one plot
export type Site = {facility: string} | {plotId: number};

// Another section can ask for a form before sending the player here. Production picks the request up when it opens.
let requested: Site | null = null;

export const requestSite = (site: Site) => {
  requested = site;
};

export const requestedSite = () => requested;

export const clearRequestedSite = () => {
  requested = null;
};
