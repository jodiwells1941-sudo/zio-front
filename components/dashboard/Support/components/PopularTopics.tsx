import React from 'react';
import { TopicItem } from '../../../../types/SupportTypes';
import TopicCard from './TopicCard';

export default function PopularTopics({ topics }: { topics: TopicItem[] }) {
  return (
    <div className="popular-topics-section">
      <h2 className="section-title">
        <svg viewBox="0 0 36 36" aria-hidden="true"><path d="m18 3 15 7.5-15 7.5L3 10.5 18 3Z"/><path d="m5 17 13 6.5L31 17M5 24l13 6.5L31 24"/></svg>
        Popular Topics
      </h2>

      <div className="topics-grid">
        {topics.map((t, index) => (
          <TopicCard key={t.title} item={t} index={index} />
        ))}
      </div>
    </div>
  );
}
