"use client";

import { submitContactFormApi } from "@/app/api/common";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { toast } from "react-toastify";

const ContactSection = () => {
	const [supportMode, setSupportMode] = useState(false);

	const submitContactForm = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();

		const form = e.currentTarget;

		const payload = {
			name: (form.elements.namedItem("full-name") as HTMLInputElement).value,
			email: (form.elements.namedItem("c-email") as HTMLInputElement).value,
			mobile: (form.elements.namedItem("phone-number") as HTMLInputElement).value,
			message: (form.elements.namedItem("contact-message") as HTMLTextAreaElement).value,
		};

		try {
			await submitContactFormApi(payload);
			toast.success('Message submitted successfully');
			form.reset();
		} catch (error) {
			console.error("Error submitting form:", error);
			toast.error('Failed to submit message. Please try again.');
		}
	}

	return (
		<section className="contact pt-120 pb-120">
			<div className="container">
				<div className="row justify-content-center">
					<div className="col-12 col-xl-8">
						<div
							className="section__header text-center mb-55"
							data-aos="fade-up"
							data-aos-duration="600"
						>
							<div className="contact-mode-tabs"><button type="button" className={!supportMode ? "active" : ""} onClick={() => setSupportMode(false)}><i className="ti ti-mail" /> Contact</button><button type="button" className={supportMode ? "active" : ""} onClick={() => setSupportMode(true)}><i className="ti ti-headset" /> Get Support</button></div>
							<h2 className="title-animation fw-6 mt-25">Let Us Help <em>You</em></h2>
							<p className="mt-25">
								Get in touch with us for questions, feedback, or support.
								We&apos;re here to assist with your account or any service
								inquiries.
							</p>
						</div>
					</div>
				</div>
				<div className="row gutter-24">
					<div className="col-12 col-lg-5 col-xl-4">
						<div className="contact__content">
							<div
								className="contact__content-single"
								data-aos="fade-up"
								data-aos-duration="600"
							>
								<div className="icon">
									<i className="ti ti-map-pin"></i>
								</div>
								<div className="content">
									<h6 className="fw-6 mb-5">Main Office</h6>
									<div className="content-group">
										<p>
											<Link href="https://maps.google.com/?q=2912+Westheimer+Rd,+Santa+Ana,+Illinois+85486">
												2912 Westheimer Rd, Santa Ana, Illinois 85486{" "}
											</Link>
										</p>
									</div>
								</div>
								<i className="ti ti-building contact-card-watermark" aria-hidden="true" />
							</div>
							<div
								className="contact__content-single mt-20"
								data-aos="fade-up"
								data-aos-duration="600"
								data-aos-delay="200"
							>
								<div className="icon">
									<i className="ti ti-mail-opened"></i>
								</div>
								<div className="content">
									<h6 className="fw-6 mb-5">Email Address</h6>
									<div className="content-group">
										<p>
											<Link href="mailto:support@ziolottery.com">
												support@ziolottery.com
											</Link>
										</p>
										<p className="mt-4">
											<Link href="mailto:contact@ziolottery.com">
												contact@ziolottery.com
											</Link>
										</p>
									</div>
								</div>
								<i className="ti ti-mail contact-card-watermark" aria-hidden="true" />
							</div>
							<div
								className="contact__content-single mt-20"
								data-aos="fade-up"
								data-aos-duration="600"
								data-aos-delay="200"
							>
								<div className="icon">
									<i className="ti ti-phone-call"></i>
								</div>
								<div className="content">
									<h6 className="fw-6 mb-5">Phone Number</h6>
									<div className="content-group">
										<p>
												<Link href="tel:+15865678954">+1 (586) 567 89 54</Link>
										</p>
										<p className="mt-4">
												<Link href="tel:+14845847934">+1 (484) 584 79 34</Link>
										</p>
									</div>
								</div>
								<i className="ti ti-phone contact-card-watermark" aria-hidden="true" />
							</div>
						</div>
					</div>
					<div className="col-12 col-lg-7 col-xl-8">
						<div
							className="contact__form"
							data-aos="fade-left"
							data-aos-duration="600"
							data-aos-delay="200"
						>
							<div className="contact__form-intro">
								<h5 className="title-animation neutral-top fw-6">
								<i className="ti ti-message" /> {supportMode ? <>Get <em>Support</em></> : <>Get In <em>Touch</em></>}
								</h5>
							</div>
							<hr className="divider mt-30 mb-40" />
							<form onSubmit={submitContactForm}>
								<div className="input-wrapper">
									<label htmlFor="fullName">Your Name <span>*</span></label>
									<div className="input-single">
										<input
											type="text"
											name="full-name"
											id="fullName"
											placeholder="Enter Name"
											required
										/>
										<i className="fa-solid fa-user"></i>
									</div>
								</div>

								<div className="input-wrapper mt-30">
									<label htmlFor="cEmail">Your Email <span>*</span></label>
									<div className="input-single">
										<input
											type="email"
											name="c-email"
											id="cEmail"
											placeholder="Enter Email"
											required
										/>
										<i className="fa-solid fa-envelope"></i>
									</div>
								</div>

								<div className="input-wrapper mt-30">
									<label htmlFor="phoneNumber">Your Number</label>
									<div className="input-single">
										<input
											type="tel"
											name="phone-number"
											id="phoneNumber"
											placeholder="Phone Number"
											autoComplete="tel"
										/>
										<i className="fa-solid fa-phone"></i>
									</div>
								</div>

								<div className="input-wrapper mt-30">
									<label htmlFor="contactMessage">Your Message <span>*</span></label>
									<div className="input-single alter-input">
										<textarea
											name="contact-message"
											id="contactMessage"
											placeholder="Type your message..."
											required
										></textarea>
										<i className="fa-solid fa-comments"></i>
									</div>
								</div>

								<div className="form-cta mt-40">
									<button
										type="submit"
										aria-label="submit message"
										title="submit message"
										className="btn--primary"
									>
										<i className="ti ti-send" /> Submit Message <i className="ti ti-arrow-narrow-right"></i>
									</button>
								</div>
							</form>
						</div>
					</div>
				</div>
				<div className="contact-benefits"><div><i className="ti ti-headset" /><span><strong>24/7 Support</strong>We’re always here</span></div><div><i className="contact-benefit-shield"><Image src="/images/discover-secure-icon.svg" alt="" width={32} height={32} /></i><span><strong>Quick Response</strong>Get a reply shortly</span></div><div><i className="ti ti-lock" /><span><strong>Secure &amp; Private</strong>Your data is safe with us</span></div><div><i className="ti ti-rosette" /><span><strong>Reliable Service</strong>Trusted by thousands</span></div></div>
			</div>
		</section>
	);
};

export default ContactSection;
