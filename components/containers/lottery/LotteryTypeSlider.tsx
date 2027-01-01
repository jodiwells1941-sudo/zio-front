"use client";
import { useHomeAutoplay } from "@/hooks/useHomeAutoplay";
import Link from "next/link";
import { useId, useRef, type CSSProperties } from "react";
import Image from "next/image";
import type { Swiper as SwiperInstance } from "swiper";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Autoplay, FreeMode, Pagination, A11y } from "swiper/modules";
import "swiper/swiper-bundle.css";
import { winnerCardThemeStyle, type WinnerTheme } from "./winnerCardTheme";

import { lotteryCardAccent } from "./lotteryCardBackground";
import { lotteryThemeColor } from "./lotteryThemeOpacity";
import { Laurels } from "./WinnerShield";
import boardStyles from "./LotteryBoard.module.css";

type Winner = WinnerTheme & {
	id: number;
	name?: string;
	slug?: string;
	lottery?: WinnerTheme & { feature_img_url?: string | null };
	lottery_round_prizes?: {
		position: number;
		winner_amount?: number | string | null;
		computed_amount?: number | string | null;
		prize?: number | string | null;
	}[];
};

function firstPrizeAmount(winner: Winner): string {
	const firstPrize = winner.lottery_round_prizes?.find((prize) => prize.position === 1)
		?? winner.lottery_round_prizes?.[0];
	const amount = Number(firstPrize?.winner_amount ?? firstPrize?.computed_amount ?? firstPrize?.prize ?? 0);
	return Number.isFinite(amount) ? amount.toLocaleString("en-US") : "0";
}

function winnerSlideTheme(winner: Winner, champions: boolean, pick: boolean): CSSProperties {
	const lottery = winner.lottery ?? winner;
	const theme = winnerCardThemeStyle(lottery, winner);
	const configuredColors = [
		winner.theme_color,
		winner.theme_colors?.primary,
		lottery.theme_color,
		lottery.theme_colors?.primary,
	];
	const savedColor = configuredColors.find((color) => color && /^#[0-9a-f]{6}$/i.test(color));
	const paletteAccent = lotteryCardAccent(savedColor ?? "#a855f7", winner.name);

	if (pick) {
		const accent = savedColor ?? paletteAccent;
		return {
			...theme,
			"--pick-card-color": accent,
			"--pick-card-accent": lotteryThemeColor(accent, winner.theme_opacity ?? lottery.theme_opacity),
			"--animated-rim-color": accent,
		} as CSSProperties;
	}

	return champions ? { ...theme, "--champion-accent": paletteAccent, "--animated-rim-color": paletteAccent } as CSSProperties : theme;
}

const LotteryTypeSlider = ({ winners, champions = false, pick = false, autoplayDelay = 3000 }: { winners: Winner[]; champions?: boolean; pick?: boolean; autoplayDelay?: number }) => {
	const navigationId = useId();
	const themed = champions || pick;
	const carouselRef = useRef<HTMLDivElement>(null);
	const swiperRef = useRef<SwiperInstance | null>(null);
	useHomeAutoplay(carouselRef, () => {
		const swiper = swiperRef.current;
		if (swiper && !swiper.destroyed && !swiper.isLocked && !swiper.animating) swiper.slideNext();
	}, themed && winners.length > 1, autoplayDelay);

	return (
		<div className="row">
			<div className="col-12">
				<div ref={carouselRef} className="lottery__type-wrapper mb-25">
					<div className="lottery__type-slider swiper">
						<Swiper
							onSwiper={(instance) => { swiperRef.current = instance; }}
							modules={themed ? [Navigation, Pagination, A11y] : [Navigation, Autoplay, FreeMode]}
							loop={!themed}
							rewind={themed}
							speed={1000}
							slidesPerView={1}
							slidesPerGroup={1}
							spaceBetween={themed ? 14 : 24}
							freeMode={!themed}
							centeredSlides={!themed}
							autoplay={themed ? false : {
								delay: 3000,
								disableOnInteraction: false,
								pauseOnMouseEnter: true,
							}}
							pagination={themed ? { clickable: true } : false}
							navigation={themed ? {
								prevEl: `[data-champion-prev="${navigationId}"]`,
								nextEl: `[data-champion-next="${navigationId}"]`,
							} : {
								nextEl: ".next-lottery",
								prevEl: ".prev-lottery",
							}}
							breakpoints={{
								576: {
									slidesPerView: 2,
								},
								992: {
									slidesPerView: 3,
								},
							}}
						>
							{winners?.map((winner) => (
								<SwiperSlide key={winner.id}>
									<div className={`lottery__type lt-type-two text-center ${themed ? boardStyles.animatedRimCard : ""}`} style={winnerSlideTheme(winner, champions, pick)}>
										{themed && <span className={`${boardStyles.animatedRim} ${boardStyles.animatedRimPoints}`} aria-hidden="true" />}
										<div className="thumb text-center w-100">
											<Image
												width={150}
												height={150}
													src={winner?.lottery?.feature_img_url || "/images/new/lucky-day.png"}
													alt={winner.name || "Lottery logo"}
											/>
										</div>
										<div className="content">
											<h6 className="fw-8 title">
												<Link
													href={`/lottery-details/${winner?.slug ?? ""}`}
												>
															{winner.name || "Lottery Name"}
												</Link>
											</h6>

											<div className="mt-16 d-flex align-items-center justify-content-center gap-1 ps-1">
												<Image
													width={20}
													height={20}
													src={"/images/new/rank-cap.png"}
													alt="rank"
												/>
												<span className="text-xl">
																<b>1st Prize</b>
												</span>
											</div>

											{champions ? (
												<div className="champion-prize">
													<Laurels />
													<strong>${firstPrizeAmount(winner)}</strong>
													<Laurels right />
												</div>
											) : <>
											<h4 className="pl-3 d-none d-md-block">
													<b>${firstPrizeAmount(winner)}</b>
											</h4>
											<h2 className="pl-3 d-md-none">
													<b>${firstPrizeAmount(winner)}</b>
											</h2>
											</>}
										</div>
									</div>
								</SwiperSlide>
							))}
						</Swiper>
					</div>
					{themed && (
						<>
							<button type="button" data-champion-prev={navigationId} className="swiper-button-prev" aria-label="Previous winners" />
							<button type="button" data-champion-next={navigationId} className="swiper-button-next" aria-label="Next winners" />
						</>
					)}
					{!themed && <div className="slider-navigation">
						<button
							type="button"
							aria-label="prev slide"
							title="prev slide"
							className="prev-lottery slider-btn"
						>
							<i className="fa-solid fa-angle-left"></i>
						</button>
						<button
							type="button"
							aria-label="next slide"
							title="next slide"
							className="next-lottery slider-btn"
						>
							<i className="fa-solid fa-angle-right"></i>
						</button>
					</div>}
				</div>
			</div>
		</div>
	);
};

export default LotteryTypeSlider;
