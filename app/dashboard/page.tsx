'use client';

import React, { useEffect, useState } from 'react';
import BettingWinners from '@/components/containers/lottery/BettingWinners';
import LotteryWinnerCards from '@/components/containers/lottery/LotteryWinnerCards';
import DashboardPage from '@/components/dashboard/mobileDesign/DashboardPage';
import InvestmentSection from '@/components/dashboard/Investment/InvestmentSection';
import LotterySectionTwo from '@/components/dashboard/LotterySectionTwo';
import { getLotteryWinners } from '../api/lottery';
import styles from './dashboardHome.module.css';
import DashboardCardSlider from './DashboardCardSlider';

// Main Page Component
const HomePage: React.FC = () => {

  const [winners, setWinners] = useState<Parameters<typeof BettingWinners>[0]['winners']>(null);

  const getWinners = async () => {
    const res = await getLotteryWinners();
    setWinners(res?.data || []);
  };

  useEffect(() => {
    getWinners();
  }, []);

  return (
    <main className={`content-area flex-grow-1 ${styles.homeContent}`}>
      <DashboardPage />

      {/* Lottery Cards Section */}
      <div className={`investment-area compact-lottery-board ${styles.lotterySection}`}>
        <div className="sec-title-content2">
          <h2>
            Play the Lottery Online with <br className="d-none d-lg-block" /> Official Tickets
          </h2>
          <p>
            Check your ticket numbers to see if you are a Winner in the Dream Lottery.
          </p>
        </div>

        <DashboardCardSlider label="lottery"><LotterySectionTwo roundShow={4} /></DashboardCardSlider>
      </div>

      <div className={styles.resultsSection}>
        <InvestmentSection title="Choose an Investment Package" description="Compare active plans, then select one to review its duration and payout details." wrapperClassName="" renderCards={(cards) => <DashboardCardSlider label="investment">{cards}</DashboardCardSlider>} />
      </div>

      {/* Latest Results Section */}
      <div className={`investment-history-area ${styles.resultsSection}`}>
        <div className="sec-title-content2">
          <h2>Recent Champions in Action</h2>
        </div>
        <DashboardCardSlider label="champions"><BettingWinners winners={winners} compact /></DashboardCardSlider>
      </div>

      <div className={`investment-history-area ${styles.resultsSection} ${styles.pickNumbersSection}`}>
        <div className="sec-title-content2">
          <h2>Pick Your Winning Numbers</h2>
          <p>
            Explore the latest draws and find your next winning number.
          </p>
        </div>
        <DashboardCardSlider label="winning numbers"><LotteryWinnerCards compact /></DashboardCardSlider>
      </div>

    </main>
  );
};

export default HomePage;
