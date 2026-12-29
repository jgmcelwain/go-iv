import { useDevice } from '../hooks/useDevice';
import { FC } from 'react';
import { Pokemon } from '../data/pokedex';

const SpeciesTypeIcons: FC<{ types: Pokemon['types'] }> = ({ types }) => {
  const { typeIcon } = useDevice();
  return (
    <div className='flex -space-x-1 relative z-0' aria-hidden>
      {types.map((type, typeIndex) => (
        <div
          key={type}
          title={type.charAt(0).toUpperCase() + type.slice(1)}
          className={`h-5 w-5 rounded-full overflow-hidden border-[1.5px] border-white dark:border-gray-800 ${
            typeIndex === 0 ? 'z-10' : 'z-0'
          }`}
        >
          <img src={typeIcon(type)} alt={type} className='h-full w-full' />
        </div>
      ))}
    </div>
  );
};

export default SpeciesTypeIcons;
