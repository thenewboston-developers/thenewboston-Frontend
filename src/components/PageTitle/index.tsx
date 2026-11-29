import {useLayoutEffect} from 'react';
import {useSelector} from 'react-redux';
import {useLocation} from 'react-router-dom';

import {RootState} from 'types';
import {getPageTitle} from 'utils/pageTitles';

const PageTitle = () => {
  const {pathname, search} = useLocation();
  const title = useSelector((state: RootState) => getPageTitle(pathname, search, state));

  // Update before pageview effects run, including on client-side navigation and when page data arrives.
  useLayoutEffect(() => {
    document.title = title;
  }, [title]);

  return null;
};

export default PageTitle;
