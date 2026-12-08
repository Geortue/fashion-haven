import { Fragment } from "react";
import { useSelector } from "react-redux";
import {
  selectCategoriesMap,
  selectCategoriesIsLoading,
  selectCategoriesError,
} from "../../store/categories/category.selector";
import Spinner from "../../components/spinner/spinner.component";
import { ErrorMessage } from "../category/category.styles";
import CategoryPreview from "../../components/category-preview/category-preview.component";

const CategoriesPreview = () => {
  const categoriesMap = useSelector(selectCategoriesMap);
  const isLoading = useSelector(selectCategoriesIsLoading);
  const error = useSelector(selectCategoriesError);

  return (
    <Fragment>
      {isLoading ? (
        <Spinner />
      ) : error ? (
        <ErrorMessage>Sorry, we couldn't load the shop: {error}</ErrorMessage>
      ) : (
        Object.keys(categoriesMap).map((title) => {
          const products = categoriesMap[title];
          return (
            <CategoryPreview key={title} title={title} products={products} />
          );
        })
      )}
    </Fragment>
  );
};

export default CategoriesPreview;
