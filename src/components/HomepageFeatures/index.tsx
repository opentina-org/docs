import type {ReactNode} from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import Translate from '@docusaurus/Translate';
import Heading from '@theme/Heading';
import styles from './styles.module.css';

export default function HomepageFeatures(): ReactNode {
  return (
    <section className={styles.features}>
      <div className="container">
        <div className="row">
          <div className="col col--4">
            <div className={clsx('padding-horiz--md', styles.card)}>
              <Heading as="h3">
                <Translate id="homepage.card.docs.title" description="Homepage card title">
                  文档
                </Translate>
              </Heading>
              <p>
                <Translate id="homepage.card.docs.desc" description="Homepage card body">
                  产品说明、使用指南与参考文档。
                </Translate>
              </p>
              <Link
                className="button button--outline button--primary"
                to="/docs/documentation/overview">
                <Translate id="homepage.card.cta" description="Homepage card link">
                  查看
                </Translate>
              </Link>
            </div>
          </div>
          <div className="col col--4">
            <div className={clsx('padding-horiz--md', styles.card)}>
              <Heading as="h3">
                <Translate id="homepage.card.support.title" description="Homepage card title">
                  相关支持
                </Translate>
              </Heading>
              <p>
                <Translate id="homepage.card.support.desc" description="Homepage card body">
                  常见问题、排错与已知问题。
                </Translate>
              </p>
              <Link
                className="button button--outline button--primary"
                to="/docs/support/overview">
                <Translate id="homepage.card.cta" description="Homepage card link">
                  查看
                </Translate>
              </Link>
            </div>
          </div>
          <div className="col col--4">
            <div className={clsx('padding-horiz--md', styles.card)}>
              <Heading as="h3">
                <Translate id="homepage.card.projects.title" description="Homepage card title">
                  项目列表
                </Translate>
              </Heading>
              <p>
                <Translate id="homepage.card.projects.desc" description="Homepage card body">
                  关联仓库与子项目索引。
                </Translate>
              </p>
              <Link
                className="button button--outline button--primary"
                to="/docs/projects/list">
                <Translate id="homepage.card.cta" description="Homepage card link">
                  查看
                </Translate>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
