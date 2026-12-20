import PageHero from '@/components/sections/PageHero';
import VideoArchive from '@/components/sections/VideoArchive';
import SermonSection from '@/components/sections/SermonSection';

export const metadata = {
    title: 'Library | DaySpring Chapel',
    description: 'Watch sermons, HCC highlights, weekly highlights and previous services from Dayspring Chapel.',
};

export default async function LibraryPage({searchParams}) {
    const params=await searchParams;
    const collection=typeof params?.collection==='string'&&params.collection.length<=160?params.collection:'';
    return (
        <main>
            <PageHero
                title="LIBRARY"
                subtitle="Sermons, highlights and moments from our services."
                bgImage="/library-hero.png"
            />

            <div id="videos" style={{maxWidth:1440,margin:'auto',padding:'24px clamp(16px,3vw,32px) 48px',scrollMarginTop:130}}><VideoArchive key={collection} initialFolder={collection}/></div>
            <SermonSection audioOnly />

            
        </main>
    );
}
