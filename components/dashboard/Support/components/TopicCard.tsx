import React from 'react';
import { TopicItem } from '../../../../types/SupportTypes';

const topicDescriptions: Record<string, string> = {
  Account: 'Manage your account',
  Support: 'Get support & help',
  'Bonus promotions': 'Offers & special rewards',
  Winning: 'Prize & payout info',
  Education: 'Learn & play smart',
  Security: 'Keep your account safe',
  Retailers: 'Buy from trusted sellers',
  Partnerships: 'Business & affiliate',
};

export default function TopicCard({ item, index }: { item: TopicItem; index: number }) {
  return (
    <div className={`topic-card ${item.glowClass}`}>
      <div className="icon-box">
        <span className={`topic-icon topic-icon-${index}`} aria-hidden="true" />
      </div>
      <h3>{item.title}</h3>
      <p>{topicDescriptions[item.title] ?? 'Browse helpful information'}</p>
    </div>
  );
}
