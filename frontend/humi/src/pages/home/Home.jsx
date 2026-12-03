import React from 'react'
import Hero from '../../sections/herosection/Hero'
import Faqaccordion from '../../sections/faqsection/Faqaccordion'
import './Home.css'
import Fragrancehero from '../../sections/fragance/Fragnancehero'
import HomeJournal from '../../sections/journal/HomeJournal'
import Shopbyuse from '../../sections/shopbyuse/Shopbyuse'
import Productgrid from '../../sections/products/Productgrid'
import SeasonalEdit from '../../sections/season/SeasonalEdit'
import Seo from '../../components/seo/Seo'
import { SITE } from '../../utils/site'

const Home = () => {
  return (
    <div className='home-section'>
      <Seo title="Humi's Fragrance | Premium Attars & Perfumes in Kolkata, Delivered Across India" description={SITE.description} path="/" />
      <div className="hero-sec">
        <Hero/>
      </div>
      <SeasonalEdit/>
      <div className="text">
        <h1>Top Fragrances</h1>
      </div>
      <div className="products-display">
        <Productgrid/>
      </div>
      <div className="journal-section">
        <HomeJournal/>
      </div>
      <div className="fragnace-section">
        <Fragrancehero/>
      </div>
      <div className="faq-section">

        <Faqaccordion/>

      </div>
    </div>
  )
}

export default Home