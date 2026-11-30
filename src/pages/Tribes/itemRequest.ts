// The overview can point Production at something to build or make before sending the player there. Production
// picks the request up when it opens, and shows the form for it.
let requested: string | null = null;

export const requestItem = (item: string) => {
  requested = item;
};

export const requestedItem = () => requested;

export const clearRequestedItem = () => {
  requested = null;
};
