import { FC } from 'react';
import { Pokemon } from '../data/pokedex';
import Image from 'next/image';

const SpeciesTypeIcons: FC<{ types: Pokemon['types'] }> = ({ types }) => {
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
          <Image
            src={`/types/${type}.svg`}
            alt={type}
            width={20}
            height={20}
            className='h-full w-full'
          />
        </div>
      ))}
    </div>
  );
};

export default SpeciesTypeIcons;
