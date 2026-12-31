type NavbarItem = {
  title: string;
  path: string;
  submenu?: Array<{ title: string; path: string }>;
};

const NavbarData: NavbarItem[] = [
   {
    title: "Home",
    path: "/",
  },
  {
    title: "About Us",
    path: "about-us",
  },
  {
    title: "Lottery",
    path: "lottery",
  },
  {
    title: "Investment",
    path: "investment",
  },
  {
    title: "Winners",
    path: "lottery-winner",
  },
  {
    title: "Results",
    path: "lottery-result",
  },
  {
    title: "Contact Us",
    path: "contact-us",
  },
];

export default NavbarData;
