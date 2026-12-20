import {CurrencyListing} from 'types/currencies';

// A currency the currencies page puts on show, with the words it is presented with. They are chosen in the admin
// of the API, and every one of them may be left empty
export interface FeaturedCurrency {
  // The color of the highlights, as in "#d4ed92"
  accent_color: string;
  currency: CurrencyListing;
  // Replaces the description of the currency
  description: string;
  // What follows the first sentence is shown in the accent color
  headline: string;
  id: number;
  // A button that leads to a page outside of the platform
  link_label: string;
  link_url: string;
  // Small print below the buttons
  note: string;
  position: number;
}
