import PropTypes from "prop-types";
import { useState } from "react";

import AboutDescrip from "./AboutDescrip";
import Specification from "./Specification";
import Shipping from "./Shipping";
import Download from "./Download";
const DescripTabs = ({ single_product }) => {
  const [activeTab, setActiveTab] = useState('About');
  return (
    <div>
      <div className=''>
        <div className='flex flex-wrap items-center justify-between gap-6 pt-10 pb-6 Mycontainer'>
          <div className='flex flex-wrap gap-4 '>
            <button
              type='button'
              className={` uppercase  focus:outline-none text-sm font-semibold ${
                activeTab === 'About'
                  ? ' text-smallHeader border-b-2 border-smallHeader '
                  : 'text-tabsColor'
              }`}
              onClick={() => setActiveTab('About')}
            >
              About
            </button>
            <button
              type='button'
              className={`  uppercase focus:outline-none text-sm font-semibold ${
                activeTab === 'Specification'
                  ? ' text-smallHeader border-b-2 border-smallHeader'
                  : ' text-tabsColor '
              }`}
              onClick={() => setActiveTab('Specification')}
            >
              Specification
            </button>
            <button
              type='button'
              className={` uppercase  focus:outline-none text-sm font-semibold ${
                activeTab === 'Shipping & Delivery'
                  ? ' text-smallHeader border-b-2 border-smallHeader'
                  : 'text-tabsColor'
              }`}
              onClick={() => setActiveTab('Shipping & Delivery')}
            >
              Shipping & Delivery
            </button>
            <button
              type='button'
              className={` uppercase  focus:outline-none text-sm font-semibold ${
                activeTab === 'Download'
                  ? ' text-smallHeader border-b-2 border-smallHeader'
                  : 'text-tabsColor'
              }`}
              onClick={() => setActiveTab('Download')}
            >
              Order Process
            </button>
          </div>
        </div>
      </div>
      <div>
        <AboutDescrip activeTab={activeTab} single_product={single_product} />
        <Shipping activeTab={activeTab} single_product={single_product} />
        <Download activeTab={activeTab} single_product={single_product} />
        <Specification activeTab={activeTab} single_product={single_product} />
      </div>
    </div>
  );
};

DescripTabs.propTypes = {
  single_product: PropTypes.object,
};

export default DescripTabs;
