import RequestForm from "@/components/RequestForm";

export default function Home() {
  return (
    <main className="min-h-screen py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl md:text-6xl mb-4">
            Создайте свой идеальный сайт
          </h1>
          <p className="mt-3 max-w-md mx-auto text-base text-gray-500 sm:text-lg md:mt-5 md:text-xl md:max-w-3xl">
            Закажите стильный свадебный альбом, онлайн-приглашение или сайт с историей вашей любви (Лавстори).
            Мы создаем адаптивные сайты, которые идеально выглядят как на ПК, так и на телефонах.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
          {[
            {
              emoji: "💍",
              bgColor: "bg-pink-100",
              textColor: "text-pink-500",
              title: "Свадебный альбом",
              description: "Цифровая галерея ваших лучших фотографий со свадьбы.",
            },
            {
              emoji: "✉️",
              bgColor: "bg-blue-100",
              textColor: "text-blue-500",
              title: "Приглашение",
              description: "Стильный сайт-приглашение для гостей с деталями мероприятия и RSVP.",
            },
            {
              emoji: "❤️",
              bgColor: "bg-red-100",
              textColor: "text-red-500",
              title: "Лавстори",
              description: "Сайт с историей вашего знакомства и развития отношений.",
            },
          ].map((card, index) => (
            <div key={index} className="bg-white rounded-xl shadow-md overflow-hidden flex flex-col">
              <div className={`${card.bgColor} h-48 flex items-center justify-center`}>
                <span className={`${card.textColor} text-5xl`}>{card.emoji}</span>
              </div>
              <div className="p-6 flex-1">
                <h3 className="text-xl font-semibold mb-2">{card.title}</h3>
                <p className="text-gray-600">{card.description}</p>
              </div>
            </div>
          ))}
        </div>

        <div id="order-form" className="flex justify-center">
          <RequestForm />
        </div>
      </div>
    </main>
  );
}
