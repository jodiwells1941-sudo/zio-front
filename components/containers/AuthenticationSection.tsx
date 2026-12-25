"use client";

import dynamic from "next/dynamic";
import Image from "next/image";



import RegisterForm from "../widgets/RegisterForm";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { useSearchParams } from "next/navigation";

const AuthenticationForm = dynamic(
	() => import("../widgets/AuthenticationForm")
);

type TabKey = "signin" | "signup";

const AuthenticationSection = ({ initialTab = "signin" }: { initialTab?: TabKey }) => {

	const [tab, setTab] = useState<TabKey>(initialTab);
	const isSignIn = useMemo(() => tab === "signin", [tab]);
	const searchParams = useSearchParams();

	useEffect(() => {
		if (searchParams.get("verified") === "1") {
		toast.success("Email verified successfully! You can now sign in.");
		}
	}, []);

	return (
		<section className="authentication py-4 pt-md-120 pb-md-120" data-auth-tab={tab}>
			<div className="container">
				<div className="row align-items-center">

					{/* Conditional Render */}
						<div className="col-12 col-lg-6 col-xl-6 mx-auto">
								<div className="authentication__inner" data-aos="fade-right" data-aos-duration="600">
									<div className="authentication__content mt-md-5 mt-0 text-center">
										{isSignIn && <div className="auth-welcome-icon" aria-hidden="true"><Image src="/images/authentication/signin-welcome-icon.png" width={1492} height={1054} alt="" sizes="122px" /></div>}
										<h4 className="neutral-top fw-6 mb-md-10">
											{isSignIn ? <>Welcome <em>Back!</em></> : <>Create Your <em>Account</em></>}
										</h4>
										<p>{isSignIn ? "Sign In To Your Account And Continue Your Lottery Journey." : "Join Zio Lottery and Explore a World of Possibilities"}</p>
									</div>

									{/* tab button */}
									<div className="d-flex justify-content-center pb-5 pt-4">
										<div className="d-flex gap-5 border-bottom border-dark-light w-100">
											<button
												type="button"
												onClick={() => setTab("signin")}
												className={[
												"bg-transparent border-0 py-3 px-2 fw-semibold text-xxl w-100 d-flex justify-content-center",
												isSignIn ? "text-warning border-bottom border-2 border-warning" : "text-white",
												].join(" ")}
											>
												Sign In
											</button>

											<button
												type="button"
												onClick={() => setTab("signup")}
												className={[
												"bg-transparent border-0 py-3 px-2 fw-semibold text-xxl w-100 d-flex justify-content-center",
												!isSignIn ? "text-warning border-bottom border-2 border-warning" : "text-white",
												].join(" ")}
											>
												Sign Up
											</button>
										</div>
									</div>

									<div className="authentication__form mt-md-55">
										{isSignIn ? (
											<AuthenticationForm />
										) : (
											<RegisterForm />
										)}
									</div>
									{isSignIn && <div className="auth-benefits">
										<div><span className="secure-safe-icon" aria-hidden="true" /><span><strong>Secure &amp; Safe</strong>Access your account securely</span></div>
										<div><i className="ti ti-bolt" aria-hidden="true" /><span><strong>Fast Access</strong>Login and play in seconds</span></div>
										<div><i className="ti ti-headset" aria-hidden="true" /><span><strong>24/7 Support</strong>We’re always here for you</span></div>
									</div>}
								</div>

						</div>

					<div className="col-12 col-lg-6 col-xl-5 offset-xl-1">
                        <div className="authentication__reference-art" aria-hidden="true">
                            <Image src={isSignIn ? "/images/authentication/signin-art.png" : "/images/authentication/account-art.png"} width={1024} height={1024} alt="" sizes="(max-width: 991px) 90vw, 50vw" priority />
                        </div>
					</div>
				</div>
            </div>
        </section>
	);
};

export default AuthenticationSection;
