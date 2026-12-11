export async function getServerSideProps() {
  return {
    redirect: {
      destination: "/pilih.html",
      permanent: false,
    },
  };
}

export default function Home() {
  return null;
}
