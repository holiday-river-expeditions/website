import { buttonClasses } from '@/components/ui/Button';
import { eNewsSignupUrl } from '@/lib/arctic';

/**
 * Footer e-news block. Holiday keeps its list in Arctic, so this links to
 * Arctic's own signup form (as bikeraft.com does) and the site stores no
 * addresses. A plain link, not a field: the form asks for a name too, and an
 * address typed here would have to travel in the URL.
 */
export function NewsletterSignup() {
    return (
        <div className='max-w-md'>
            <h2 className='font-alt-gothic text-section font-medium uppercase text-holiday-red'>
                The River Is Calling.
                <br />
                It Told Us To Email You.
            </h2>

            <a
                href={eNewsSignupUrl()}
                className={buttonClasses({ className: 'mt-6' })}
            >
                Sign Up for E-News
            </a>

            <p className='mt-4 text-body font-bold leading-body text-onyx'>
                Stay in the loop
            </p>
            <p className='mt-2 text-body leading-body text-onyx/80'>
                Trip dates, river updates, specials, and the occasional story
                from the canyon.
            </p>
        </div>
    );
}
