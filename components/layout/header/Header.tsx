'use client';

import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import NavbarData from "@/public/data/navbar-data";
import { isActiveNavPath } from "./navActive";
import activeStyles from "./HeaderActive.module.css";
import logo from "@/public/images/logo.png";
import TopGames from "./TopGames";
import { useAuth } from "@/hooks/useAuth";
const HeaderClient = dynamic(() => import("./HeaderClient"));
const SearchTrigger = dynamic(() => import("./SearchTrigger"));
const OffcanvasTrigger = dynamic(() => import("./OffcanvasTrigger"));
const LanguageSelector = dynamic(
	() => import("@/components/layout/header/LanguageSelector")
);
interface HeaderProps {
	showTopGames?: boolean;
	homeHref?: string;
	logoOnly?: boolean;
}

const Header = ({ homeHref = "/", logoOnly = false }: HeaderProps) => {
	const {isLoggedIn} = useAuth();
	const pathname = usePathname();

	if (logoOnly) {
		return (
			<header className="header header--logo-only">
				<div className="container">
					<div className="navbar-logo">
						<Link href={homeHref} aria-label="Zio Lottery home">
							<Image src={logo} alt="Zio Lottery" />
						</Link>
					</div>
					<Link href={homeHref} className="auth-back-home">
						<i className="ti ti-arrow-left" aria-hidden="true" />
						Back to Home
					</Link>
				</div>
			</header>
		);
	}

	return (
		<HeaderClient homeHref={homeHref}>
			<header className="header">
				<div className="container">
					<div className="row">
						<div className="col-12">
							<div className="main-header__menu-box">
								<nav className="navbar p-0">
									<div className="navbar__intro">
										<div className="navbar-logo">
											<Link href={homeHref}>
												<Image src={logo} alt="Image" />
											</Link>
										</div>
										 <TopGames />
									</div>

									<div className="navbar__menu d-none d-xl-block">
										<ul className="navbar__list">
											{NavbarData.map((item, index) => {
												const active = isActiveNavPath(pathname, item.path);
												return item.submenu ? (
													<li
														className="navbar__item navbar__item--has-children nav-fade"
														key={index}
													>
														<Link
															href="#"
									onClick={(event) => event.preventDefault()}
																	className={`navbar__dropdown-label dropdown-label-alter${active ? ` ${activeStyles.active}` : ""}`}
															aria-label="dropdown menu"
														>
															{item.title}
														</Link>
														<ul className="navbar__sub-menu">
															{item.submenu.map((sub, i) => (
																<li key={i}>
																	<Link href={`/${sub.path}`} className={isActiveNavPath(pathname, sub.path) ? activeStyles.active : undefined} aria-current={isActiveNavPath(pathname, sub.path) ? "page" : undefined}>
																		{sub.title}
																	</Link>
																</li>
															))}
														</ul>
													</li>
												) : (
													<li className="navbar__item nav-fade" key={index}>
														<Link href={item.path === '/' ? homeHref : item.path?.startsWith('/') ? item.path : `/${item.path}`} className={active ? activeStyles.active : undefined} aria-current={active ? "page" : undefined}>
															{item.title}
														</Link>
													</li>
												);
											})}
										</ul>
									</div>

									<div className="navbar__options">
										<div className="navbar__mobile-options">
											<div className="navbar__mobile-icons">
												<div className="search-box">
													<SearchTrigger />
												</div>
												<LanguageSelector />
											</div>

											<div className="navbar__cta d-none d-sm-flex">
												{isLoggedIn ? (
													<Link href="/dashboard" className="btn--primary px-3">
														Dashboard <i className="ti ti-arrow-narrow-right"></i>
													</Link>
												) : (
													<>
														<Link href="/sign-in" className="btn--secondary">
															Sign In <i className="ti ti-arrow-narrow-right"></i>
														</Link>
														<Link href="/sign-up" className="btn--primary">
															Sign Up <i className="ti ti-arrow-narrow-right"></i>
														</Link>
													</>
												)}
											</div>
										</div>

										<OffcanvasTrigger />
									</div>
								</nav>
							</div>
						</div>
					</div>
				</div>
			</header>
		</HeaderClient>
	);
};

export default Header;
