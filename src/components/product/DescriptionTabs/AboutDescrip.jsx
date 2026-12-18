import PropTypes from "prop-types";

const AboutDescrip = ({ activeTab, single_product }) => {

  return (
    <>
      {activeTab === 'About' && (
        <div className='Mycontainer  gap-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[46%_25%_25%]  lg:pb-24 md:pb-24 pb-8'>
          <div className=''>
            <h1 className="font-semibold text-base">Description</h1>
            <p className='text-sm text-gray-900 leading-6 pt-3 max-w-[540px] '>
              {single_product?.product?.description || "No Description For This Product"}
            </p>
            {/* <p className='text-sm text-stock pt-4 max-w-[540px]'>
              Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do
              eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut
              enim ad minim veniam, quis nostrud exercitation ullamco laboris
              nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in
              reprehenderit in voluptate velit esse cillum dolore eu fugiat
              nulla pariatur.
            </p> */}
          </div>
          {/* <div className=''>
            <h1 className='pb-1 text-brand'>Feature</h1>
            {features.map((items, i) => {
              return (
                <div key={i} className='flex items-center gap-2 pt-3'>
                  <p className='text-xl text-smallHeader '>{items.icon}</p>
                  <p className='text-sm text-brand'>{items.descrip}</p>
                </div>
              );
            })}
          </div> */}
          {/* <div className=''>
            <h1 className='pb-1 text-brand'>Shipping Information</h1>

            {shipping.map((ship, i) => {
              return (
                <div key={i} className='flex flex-wrap items-center gap-1 pt-3'>
                  <p className='text-sm text-brand'>{ship.title}</p>
                  <p className='text-sm text-tabsColor'>{ship.value}</p>
                </div>
              );
            })}
          </div> */}
        </div>
      )}
    </>
  );
};

AboutDescrip.propTypes = {
  activeTab: PropTypes.string,
  single_product: PropTypes.object,
};

export default AboutDescrip;
