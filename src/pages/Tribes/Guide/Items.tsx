import {useLayoutEffect, useRef, useState} from 'react';
import {Link, useLocation} from 'react-router-dom';
import {ArrowDown, ArrowLeft, ChevronDown, Clock3, GraduationCap, MapPin, Search} from 'lucide-react';

import ItemIcon from '../art/ItemIcon';
import {count, duration, label} from '../common';
import {researchLevel} from '../Research/model';
import {Button, Field} from '../Styles';

import {Catalog, CraftingNode, craftingTree, madeWhere, recipeInputs} from './crafting';
import {Finder, ItemDetails} from './ItemStyles';

export const itemLink = (item: string) => ({search: `?item=${encodeURIComponent(item)}`});

const ItemLink = ({item, quantity}: {item: string; quantity?: number}) => (
  <Link className="item-link" to={itemLink(item)}>
    <ItemIcon item={item} size={28} />
    <span>{label(item)}</span>
    {quantity !== undefined && <b>× {count(quantity)}</b>}
  </Link>
);

interface FinderProps {
  items: string[];
  missing: boolean;
  onQuery: (query: string | null) => void;
  query: string | null;
}

// A closed list has no query. An empty search shows the whole catalog.
export const ItemFinder = ({items, missing, onQuery, query}: FinderProps) => {
  const finder = useRef<HTMLElement>(null);
  const location = useLocation();
  const matches =
    query === null ? [] : items.filter((item) => label(item).toLowerCase().includes(query.trim().toLowerCase()));

  useLayoutEffect(() => {
    if (location.hash !== '#guide-items' && !missing) return;
    finder.current?.focus({preventScroll: true});
    finder.current?.scrollIntoView?.({block: 'start'});
  }, [location.hash, missing]);

  return (
    <Finder aria-labelledby="items-title" id="guide-items" ref={finder} tabIndex={-1}>
      <div className="find-items">
        <div>
          <h2 id="items-title">Crafting trees</h2>
          <p>Follow a recipe down to the raw resources you need.</p>
        </div>
        <Field>
          <Search aria-hidden size={17} />
          <input
            aria-label="Search items"
            onChange={(event) => onQuery(event.target.value || null)}
            placeholder="Search items"
            type="search"
            value={query ?? ''}
          />
        </Field>
        <Button
          $secondary
          aria-expanded={query !== null}
          onClick={() => onQuery(query === null ? '' : null)}
          type="button"
        >
          {query === null ? 'Browse all' : 'Close list'}
        </Button>
      </div>
      {missing && <p role="status">This item isn’t in the current catalog. Choose another item.</p>}
      {query !== null &&
        (matches.length ? (
          <div className="item-links">
            {matches.map((item) => (
              <ItemLink item={item} key={item} />
            ))}
          </div>
        ) : (
          <p role="status">No matching items. Try a different name.</p>
        ))}
    </Finder>
  );
};

const Branch = ({catalog, node}: {catalog: Catalog; node: CraftingNode}) => {
  const [open, setOpen] = useState(true);
  const {children, cycle, item, quantity} = node;
  const branch = children.length > 0;

  return (
    <li>
      <div className="ingredient">
        {branch && (
          <button
            aria-expanded={open}
            aria-label={`Ingredients for ${label(item)}`}
            onClick={() => setOpen(!open)}
            type="button"
          >
            <ChevronDown aria-hidden size={17} />
          </button>
        )}
        <ItemLink item={item} quantity={quantity} />
        {branch && <small>{madeWhere(catalog, item)}</small>}
        {cycle && <small>Circular recipe</small>}
      </div>
      {branch && (
        <ul hidden={!open}>
          {children.map((child) => (
            <Branch catalog={catalog} key={child.item} node={child} />
          ))}
        </ul>
      )}
    </li>
  );
};

const Resource = ({catalog, item}: {catalog: Catalog; item: string}) => {
  const producers = Object.keys(catalog.buildings).filter((name) => catalog.buildings[name].resource === item);
  const terrain = Object.entries(catalog.land ?? {})
    .filter(([, land]) => land.resource === item)
    .map(([name]) => label(name));

  return (
    <section className="item-card">
      <h3>How to get it</h3>
      {terrain.length ? (
        <>
          <p>Gather this resource directly in Work. It needs no ingredients.</p>
          <strong className="terrain">
            <MapPin aria-hidden size={16} /> {terrain.join(' · ')}
          </strong>
        </>
      ) : (
        <p>This item has no crafting recipe in the catalog.</p>
      )}
      {producers.length > 0 && (
        <>
          <p>For automatic production, build on matching ground.</p>
          {producers.map((name) => (
            <ItemLink item={name} key={name} />
          ))}
        </>
      )}
    </section>
  );
};

export const ItemPage = ({catalog, item}: {catalog: Catalog; item: string}) => {
  const {facilities, root, totals} = craftingTree(catalog, item);
  const page = useRef<HTMLElement>(null);
  const recipe = catalog.recipes[item];
  const uses = Object.keys(catalog.recipes).filter((name) => recipeInputs(catalog, name)[item]);

  useLayoutEffect(() => {
    page.current?.focus({preventScroll: true});
    page.current?.scrollIntoView?.({block: 'start'});
  }, [item]);

  return (
    <ItemDetails aria-labelledby="item-title" ref={page} tabIndex={-1}>
      <nav aria-label="Item navigation" className="item-nav">
        <Link className="back-link" to={{hash: '#guide-items', search: ''}}>
          <ArrowLeft aria-hidden size={16} /> Back to guide
        </Link>
        {root.children.length > 0 && (
          <a className="totals-link" href="#guide-totals">
            Raw totals <ArrowDown aria-hidden size={16} />
          </a>
        )}
      </nav>
      <header>
        <div className="item-art">
          <ItemIcon item={item} size={64} />
        </div>
        <div>
          <span className="eyebrow light">{recipe ? 'Crafting tree' : 'Item guide'}</span>
          <h2 id="item-title">{label(item)}</h2>
          {recipe && (
            <div className="recipe-facts">
              <span>{madeWhere(catalog, item)}</span>
              <span>
                <Clock3 aria-hidden size={15} /> {duration(recipe.seconds)} base time
              </span>
              {!!recipe.research_level && (
                <span>
                  <GraduationCap aria-hidden size={17} /> Research at {researchLevel(recipe.research_level, catalog)}
                </span>
              )}
            </div>
          )}
        </div>
      </header>
      {root.children.length ? (
        <div className="recipe-layout">
          <section aria-label="Crafting tree" className="item-card">
            <h3>Ingredients</h3>
            <p>Each branch shows the amounts needed for one finished item.</p>
            <ul className="branches">
              {root.children.map((node) => (
                <Branch catalog={catalog} key={node.item} node={node} />
              ))}
            </ul>
          </section>
          <div className="summary">
            <section aria-label="Raw resource totals" className="item-card" id="guide-totals">
              <h3>Raw resource totals</h3>
              <p>Combined across all branches.</p>
              {Array.from(totals, ([name, amount]) => (
                <ItemLink item={name} key={name} quantity={amount} />
              ))}
            </section>
            {facilities.length > 0 && (
              <section aria-label="Facilities" className="item-card">
                <h3>Facilities</h3>
                <p>The totals exclude the cost of building these facilities.</p>
                {facilities.map((name) =>
                  catalog.buildings[name] || catalog.recipes[name] ? (
                    <ItemLink item={name} key={name} />
                  ) : (
                    <strong className="item-link" key={name}>
                      {label(name)}
                    </strong>
                  ),
                )}
                {facilities.includes('workshop') && catalog.buildings.factory?.upgrades_from === 'workshop' && (
                  <p>A factory can also do workshop jobs.</p>
                )}
              </section>
            )}
          </div>
        </div>
      ) : (
        <Resource catalog={catalog} item={item} />
      )}
      {uses.length > 0 && (
        <section aria-label="Used in" className="item-card">
          <h3>Used in</h3>
          <div className="item-links">
            {uses.map((name) => (
              <ItemLink item={name} key={name} />
            ))}
          </div>
        </section>
      )}
    </ItemDetails>
  );
};
